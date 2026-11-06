import { gsap, EASE, ELASTIC, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press, ringPulse, shake } from '../../motion/micro';
import { createGoo } from '../blob-nav/goo';

/*
 * input-otp ("code slots"). One real input (one-time-code autofill, paste, native
 * editing, form reset) sits transparent over decorative slots. Each digit lands on
 * a fill that springs into its slot (rise, bounce, settle); a removed digit drains
 * (the fill's level drops). Several digits at once (paste, SMS autofill, a value
 * from outside) land one slot after another (cascade). The focused slot carries a
 * ring and a blinking caret.
 * status: 'error' tints the fills with the danger colour, shakes the row, drains
 * the slots last to first and clears the code (onChange('') at the end), then goes
 * back to 'idle' by itself. The input is empty from the first frame, so typing
 * can start again at once. 'success' merges the fills into one wash and locks the
 * input (readonly). Reduced motion: every state is instant.
 */

export type InputOtpStatus = 'idle' | 'error' | 'success';

export interface InputOtpOptions {
  /** Number of slots (1…16, default 6). */
  length?: number;
  /** Code to show. Changed later with setValue() it lands with the cascade. */
  value?: string;
  /** Initial code when `value` is not given (rendered already landed). */
  defaultValue?: string;
  /** A dot instead of each digit (default false). */
  mask?: boolean;
  /** Blinking caret in the active empty slot (default true). */
  caret?: boolean;
  /** Initial status; later changes go through setStatus(). Never animated at creation. */
  status?: InputOtpStatus;
  /** Disable the input (fades the row). */
  disabled?: boolean;
  autoFocus?: boolean;
  /** Accessible name of the input (default "Código de un solo uso" when it has none). */
  ariaLabel?: string;
  /** Word shown on the green wash when the code is right (default 'Correcto'); '' keeps the digits. */
  successLabel?: string;
  /** Fill of a landed digit, the active ring and the success wash (default --mk-accent). */
  accentColor?: string;
  /** Caret and the tint of the active slot (default --mk-text). */
  inkColor?: string;
  /** Surface of an empty slot (default --mk-surface-4). */
  slotColor?: string;
  /** Digit on the fill (default --mk-on-accent). */
  digitColor?: string;
  /** Ring and fill while rejecting (default --mk-error). */
  dangerColor?: string;
  /** Slot width in px; height and digit follow (default 44, CSS --mk-otp-size). */
  slotSize?: number;
  /** Space between slots in px (default 8). */
  gap?: number;
  /** Corner radius in px, capped at half the slot (default 12). */
  radius?: number;
  /** Spring overshoot of the landing fill, 0…0.9 (0 = critically damped; default 0.2). */
  bounce?: number;
  /** Seconds a digit takes to land or drain (default 0.3). */
  settle?: number;
  /** Pixels a digit rises into place (0 fades only; default 8). */
  rise?: number;
  /** Milliseconds between slots when several land or drain at once (default 20). */
  cascade?: number;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  /** Called when the status changes, also when a reject ends and it returns to 'idle'. */
  onStatusChange?: (status: InputOtpStatus) => void;
}

export interface InputOtpInstance extends Instance {
  setValue(value: string, notify?: boolean): void;
  /** 'error' rejects the code (drain + clear), 'success' merges and locks, 'idle' unlocks. */
  setStatus(status: InputOtpStatus): void;
  focus(): void;
  readonly value: string;
  readonly status: InputOtpStatus;
}

const STATUSES: InputOtpStatus[] = ['idle', 'error', 'success'];
const LEVEL = '--mk-otp-level';
const MERGE = '--mk-otp-merge';

const clamp = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/**
 * A damped spring as a GSAP ease that settles at the end of the tween: bounce 0 is
 * critically damped, higher values overshoot (damping ratio 1 − bounce).
 */
export function springEase(bounce = 0.2) {
  const zeta = 1 - clamp(bounce, 0.2, 0, 0.9);
  const omega = 7 / zeta;
  if (zeta >= 1) {
    const end = 1 - (1 + omega) * Math.exp(-omega);
    return (p: number) => (p >= 1 ? 1 : (1 - (1 + omega * p) * Math.exp(-omega * p)) / end);
  }
  const damped = omega * Math.sqrt(1 - zeta * zeta);
  return (p: number) => (p >= 1 ? 1 : 1 - Math.exp(-zeta * omega * p) * (Math.cos(damped * p) + ((zeta * omega) / damped) * Math.sin(damped * p)));
}

interface Cell {
  el: HTMLSpanElement;
  fill: HTMLSpanElement;
  char: HTMLSpanElement;
  /** Digit the fill holds ('' while empty or draining). */
  shown: string;
  motion: gsap.core.Animation | null;
}

/** One real input preserves native editing, mobile autofill and password managers. */
export function createInputOtp(root: HTMLElement | null, options: InputOtpOptions = {}): InputOtpInstance {
  const input = root?.querySelector<HTMLInputElement>('[data-mk-otp-input]');
  const slots = root?.querySelector<HTMLElement>('[data-mk-otp-slots]');
  if (!root || !input || !slots) return inert({ setValue() {}, setStatus() {}, focus() {}, value: '', status: 'idle' as InputOtpStatus });
  registerMotion();
  const scope = createScope();
  const length = Number.isFinite(options.length) ? Math.min(16, Math.max(1, Math.round(options.length!))) : 6;
  const clean = (text: string) => text.replace(/[^0-9]/g, '').slice(0, length);
  const bounce = clamp(options.bounce, 0.2, 0, 0.9);
  const settle = clamp(options.settle, 0.3, 0.05, 3);
  const rise = clamp(options.rise, 8, 0, 64);
  const cascade = clamp(options.cascade, 20, 0, 1000) / 1000;
  const spring = springEase(bounce);
  const original = input.value;
  const originalNodes = [...slots.childNodes];
  const hadStyle = { root: root.hasAttribute('style'), slots: slots.hasAttribute('style') };
  let value = clean(options.value ?? (input.value || options.defaultValue || ''));
  let reported = value;
  let status: InputOtpStatus = 'idle';
  let pendingReset: Event | null = null;
  let rejecting: gsap.core.Tween | null = null;

  // Registered first, so it runs last: an emptied style attribute goes away.
  scope.add(() => {
    if (!hadStyle.root && root.getAttribute('style') === '') root.removeAttribute('style');
  });
  // Colours and sizes given as options become the custom properties the CSS reads.
  const px = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) ? `${Math.max(0, n)}px` : undefined);
  const vars: Record<string, string | undefined> = {
    '--mk-otp-accent': options.accentColor,
    '--mk-otp-ink': options.inkColor,
    '--mk-otp-slot': options.slotColor,
    '--mk-otp-digit': options.digitColor,
    '--mk-otp-danger': options.dangerColor,
    '--mk-otp-size': px(options.slotSize),
    '--mk-otp-gap': px(options.gap),
    '--mk-otp-radius': px(options.radius),
  };
  for (const [name, next] of Object.entries(vars)) {
    if (!next) continue;
    const before = root.style.getPropertyValue(name);
    root.style.setProperty(name, next);
    scope.add(() => (before ? root.style.setProperty(name, before) : root.style.removeProperty(name)));
  }

  const span = (className: string) => {
    const element = document.createElement('span');
    element.className = className;
    return element;
  };
  const cells: Cell[] = Array.from({ length }, () => {
    const el = span('mk-input-otp__slot');
    const fill = span('mk-input-otp__fill');
    const char = span('mk-input-otp__char');
    el.append(fill, span('mk-input-otp__caret'), char);
    return { el, fill, char, shown: '', motion: null };
  });
  slots.replaceChildren(...cells.map((cell) => cell.el));
  scope.attr(slots, 'aria-hidden', 'true');
  scope.attr(input, 'type', 'text');
  scope.attr(input, 'inputmode', 'numeric');
  scope.attr(input, 'autocomplete', 'one-time-code');
  scope.attr(input, 'maxlength', String(length));
  scope.attr(input, 'pattern', `[0-9]{${length}}`);
  if (options.ariaLabel) scope.attr(input, 'aria-label', options.ariaLabel);
  else if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby') && !input.labels?.length) scope.attr(input, 'aria-label', 'Código de un solo uso');
  if (options.disabled) scope.attr(input, 'disabled', '');
  if (options.mask) scope.attr(root, 'data-mk-mask', '');
  if (options.caret === false) scope.attr(root, 'data-mk-no-caret', '');
  scope.attr(root, 'data-mk-ready', '');
  const baseInvalid = input.getAttribute('aria-invalid');
  const baseReadonly = input.getAttribute('readonly');

  // Animations: every one is kept so destroy() can stop it.
  const effects = new Set<gsap.core.Animation>();
  const keep = <T extends gsap.core.Animation | null>(animation: T) => {
    if (animation) effects.add(animation);
    for (const effect of effects) if (!effect.isActive() && effect.progress() === 1) effects.delete(effect);
    return animation;
  };
  const live = () => !reduced();

  const level = (cell: Cell) => parseFloat(cell.fill.style.getPropertyValue(LEVEL)) || 0;
  const opacity = (cell: Cell) => (cell.fill.style.opacity === '' ? (cell.fill.hasAttribute('data-mk-on') ? 1 : 0) : parseFloat(cell.fill.style.opacity));
  /** The fill shows something right now (landed, landing or draining). */
  const visible = (cell: Cell) => opacity(cell) > 0.01 && level(cell) < 0.99;
  const rest = (cell: Cell) => {
    cell.motion?.kill();
    cell.motion = null;
    gsap.set(cell.fill, { clearProps: 'transform,opacity' });
    cell.fill.style.removeProperty(LEVEL);
    if (cell.fill.getAttribute('style') === '') cell.fill.removeAttribute('style');
    if (!cell.shown) {
      cell.fill.removeAttribute('data-mk-glyph');
      cell.fill.removeAttribute('data-mk-danger');
    }
  };

  /** A digit lands: the fill rises into its slot on the spring; over a visible fill it refills. */
  const land = (cell: Cell, digit: string, delay: number, animate: boolean) => {
    const swap = cell.shown !== '' && cell.shown !== digit;
    const showing = animate && visible(cell);
    cell.motion?.kill();
    cell.shown = digit;
    cell.fill.dataset.mkGlyph = options.mask ? '•' : digit;
    cell.fill.removeAttribute('data-mk-danger');
    cell.fill.setAttribute('data-mk-on', '');
    if (!animate) return rest(cell);
    const to = { y: 0, scale: 1, opacity: 1, [LEVEL]: 0, duration: settle, delay, ease: spring, onComplete: () => rest(cell) };
    if (!showing) cell.motion = keep(gsap.fromTo(cell.fill, { y: rise, scale: 1 - rise / 100, opacity: 0, [LEVEL]: 0 }, to));
    else {
      // A new digit over a landed one hops; a draining fill fills up again from where it is.
      if (swap && level(cell) === 0) gsap.set(cell.fill, { y: rise / 2 });
      cell.motion = keep(gsap.to(cell.fill, to));
    }
  };

  /** A digit leaves: the fill's level drops until the slot is empty. */
  const drain = (cell: Cell, delay: number, animate: boolean) => {
    const showing = animate && visible(cell);
    const from = { opacity: opacity(cell), [LEVEL]: level(cell) };
    cell.motion?.kill();
    cell.shown = '';
    cell.fill.removeAttribute('data-mk-on');
    if (!showing) return rest(cell);
    cell.motion = keep(
      gsap.fromTo(
        cell.fill,
        from,
        { opacity: 1, y: 0, scale: 1, [LEVEL]: 1, duration: settle, delay, ease: 'power2.inOut', onComplete: () => rest(cell) },
      ),
    );
  };

  /** Fills follow the value: new digits land first to last, removed ones drain last to first. */
  const sync = (animate: boolean) => {
    const motion = animate && live();
    let landing = 0;
    const draining: Cell[] = [];
    cells.forEach((cell, i) => {
      const digit = value[i] ?? '';
      if (digit === cell.shown) return;
      if (digit) land(cell, digit, landing++ * cascade, motion);
      else draining.push(cell);
    });
    draining.reverse().forEach((cell, k) => drain(cell, k * cascade, motion));
  };

  const focused = () => document.activeElement === input;
  /** Text, active slot, selection and completeness: instant, no animation. */
  const paint = () => {
    const on = focused() && status !== 'success';
    const start = Math.min(length, input.selectionStart ?? value.length);
    const end = Math.min(length, input.selectionEnd ?? start);
    // A one-digit selection is how a filled slot is held (takeSlot): it reads as the active slot.
    const active = on && end - start <= 1 ? Math.min(length - 1, start) : -1;
    cells.forEach((cell, i) => {
      const text = value[i] ? (options.mask ? '•' : value[i]!) : '';
      if (cell.char.textContent !== text) cell.char.textContent = text;
      cell.el.toggleAttribute('data-mk-active', i === active);
      cell.el.toggleAttribute('data-mk-selected', on && end - start > 1 && i >= start && i < end);
      cell.el.toggleAttribute('data-mk-filled', i < value.length);
    });
    scope.attr(root, 'data-mk-complete', value.length === length ? '' : null);
  };

  const render = (animate = true) => {
    if (pendingReset) {
      if (pendingReset.eventPhase !== 0) return;
      if (!pendingReset.defaultPrevented) {
        value = clean(input.value);
        reported = value;
      }
      pendingReset = null;
    }
    if (input.value !== value) input.value = value;
    paint();
    sync(animate);
  };

  const report = () => {
    if (value === reported) return;
    reported = value;
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value, complete: value.length === length } }));
    if (value.length === length) {
      options.onComplete?.(value);
      root.dispatchEvent(new CustomEvent('mk:complete', { bubbles: true, detail: { value } }));
    }
  };

  const announce = () => {
    options.onStatusChange?.(status);
    root.dispatchEvent(new CustomEvent('mk:status', { bubbles: true, detail: { status } }));
  };

  const merge = (on: boolean, animate: boolean) => {
    gsap.killTweensOf(slots, MERGE);
    if (!animate || !live()) {
      if (on) slots.style.setProperty(MERGE, '1');
      else slots.style.removeProperty(MERGE);
      return;
    }
    const from = parseFloat(slots.style.getPropertyValue(MERGE)) || 0;
    keep(
      gsap.fromTo(
        slots,
        { [MERGE]: from },
        {
          [MERGE]: on ? 1 : 0,
          duration: settle * (on ? 1.6 : 1.2),
          ease: on ? spring : EASE.swatchLight,
          onComplete: () => {
            if (!on) slots.style.removeProperty(MERGE);
          },
        },
      ),
    );
  };

  /**
   * Success, the fuse-button way: behind the slots, one blob per filled slot bulges
   * into the gaps under the kit's goo filter, so the separate fills melt into one
   * shape; the wash (merge) then squares it off and the layer leaves. The digits
   * stay crisp: only the blobs are filtered.
   */
  const fusing = new Set<() => void>();
  const fuse = () => {
    const filled = cells.filter((cell) => cell.shown);
    if (filled.length < 2 || !root.getBoundingClientRect().width) return;
    const layer = document.createElement('span');
    layer.dataset.mkOtpFuse = '';
    layer.setAttribute('aria-hidden', 'true');
    const box = root.getBoundingClientRect();
    const radius = getComputedStyle(cells[0]!.el).borderRadius;
    const blobs = filled.map((cell) => {
      const at = cell.el.getBoundingClientRect();
      const blob = document.createElement('span');
      Object.assign(blob.style, { left: `${at.left - box.left}px`, top: `${at.top - box.top}px`, width: `${at.width}px`, height: `${at.height}px`, borderRadius: radius });
      layer.append(blob);
      return { blob, width: at.width };
    });
    root.insertBefore(layer, slots);
    const goo = createGoo(root, layer, { strength: 6, margin: 32 });
    const gap = parseFloat(getComputedStyle(slots).columnGap) || 8;
    const stretch = 1 + (gap * 1.5) / Math.max(1, blobs[0]!.width);
    const end = () => {
      timeline.kill();
      goo.destroy();
      layer.remove();
      fusing.delete(end);
    };
    fusing.add(end);
    goo.warm(0.12);
    const timeline = gsap
      .timeline({ onComplete: end })
      .to(blobs.map((item) => item.blob), { scaleX: stretch, scaleY: 0.86, duration: 0.26, ease: 'power2.out', stagger: { each: 0.035, from: 'center' } }, 0)
      .to(blobs.map((item) => item.blob), { scaleY: 1, duration: 0.7, ease: ELASTIC }, 0.26)
      .call(() => merge(true, true), [], 0.3)
      .call(() => goo.cool(0, 0.3), [], 0.55)
      .to(layer, { opacity: 0, duration: 0.25, ease: 'power1.out' }, 0.95);
    keep(timeline);
  };
  scope.add(() => {
    for (const end of [...fusing]) end();
  });

  /**
   * The verdict after success: the fused wash takes the success colour (green by
   * default) and the digits blur away for a check and a word ("Correcto"), so the
   * row first answers in the theme's colour and then says it was right.
   */
  const successLabel = options.successLabel ?? 'Correcto';
  let verdict: HTMLSpanElement | null = null;
  let verdictCall: gsap.core.Tween | null = null;
  const showVerdict = (animate: boolean) => {
    if (scope.disposed || status !== 'success') return;
    scope.attr(root, 'data-mk-verified', '');
    if (!successLabel) return;
    verdict?.remove();
    verdict = document.createElement('span');
    verdict.className = 'mk-input-otp__verdict';
    verdict.setAttribute('aria-hidden', 'true');
    verdict.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    verdict.append(document.createTextNode(successLabel));
    slots.append(verdict);
    if (animate && live()) {
      // The digits blur away first (CSS, .3 s); the word comes in once they are gone.
      keep(gsap.fromTo(verdict, { opacity: 0, scale: 0.7, filter: 'blur(12px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.42, delay: 0.24, ease: EASE.pop, clearProps: 'filter' }));
      const path = verdict.querySelector('path');
      if (path) keep(gsap.fromTo(path, { strokeDasharray: 24, strokeDashoffset: 24 }, { strokeDashoffset: 0, duration: 0.36, delay: 0.36, ease: 'power2.out' }));
    }
  };
  const hideVerdict = () => {
    verdictCall?.kill();
    verdictCall = null;
    verdict?.remove();
    verdict = null;
    scope.attr(root, 'data-mk-verified', null);
  };
  scope.add(hideVerdict);

  /** Leave the current status's visuals (no reject is started or finished here). */
  const leave = (animate: boolean) => {
    if (status === 'success') {
      for (const end of [...fusing]) end();
      hideVerdict();
      merge(false, animate);
      scope.attr(input, 'readonly', baseReadonly);
    }
    if (status === 'error') scope.attr(input, 'aria-invalid', baseInvalid);
    scope.attr(root, 'data-mk-status', null);
    status = 'idle';
  };

  const clearRejected = () => scope.attr(root, 'data-mk-rejected', null);

  /** End of a reject: back to idle, and the cleared code is reported unless typing replaced it. */
  const finishReject = () => {
    rejecting?.kill();
    rejecting = null;
    const changed = status === 'error';
    if (changed) leave(false);
    report();
    if (changed) announce();
  };

  const reject = () => {
    // A digit still landing (a verdict right after a paste) is set down so the whole code drains.
    const filled = cells.filter((cell) => cell.shown);
    filled.forEach(rest);
    status = 'error';
    scope.attr(root, 'data-mk-status', 'error');
    scope.attr(input, 'aria-invalid', 'true');
    announce();
    for (const cell of filled) cell.fill.setAttribute('data-mk-danger', '');
    // The code is cleared at once so the next digit can be typed while the row drains.
    value = '';
    if (input.value) input.value = '';
    if (focused()) input.setSelectionRange(0, 0);
    paint();
    if (!live() || !filled.length) {
      cells.forEach((cell) => {
        cell.shown = '';
        cell.fill.removeAttribute('data-mk-on');
        rest(cell);
      });
      keep(shake(slots, 6));
      if (!live()) scope.attr(root, 'data-mk-rejected', '');
      if (!filled.length && live()) {
        rejecting = keep(gsap.delayedCall(0.5, finishReject));
        return;
      }
      finishReject();
      return;
    }
    keep(shake(slots, 6));
    const hold = 0.3;
    filled.reverse().forEach((cell, k) => drain(cell, hold + k * cascade, true));
    rejecting = keep(gsap.delayedCall(hold + (filled.length - 1) * cascade + settle, finishReject));
  };

  const setStatus = (next: InputOtpStatus, animate = true, quiet = false) => {
    if (scope.disposed) return;
    const target = STATUSES.includes(next) ? next : 'idle';
    if (target === status) return;
    if (status === 'error') {
      // Leaving a reject early: the slots keep draining, the code stays cleared.
      rejecting?.kill();
      rejecting = null;
      leave(animate);
      report();
    } else leave(animate);
    clearRejected();
    if (target === 'error') {
      if (animate) return reject();
      status = 'error';
      scope.attr(root, 'data-mk-status', 'error');
      scope.attr(input, 'aria-invalid', 'true');
    } else if (target === 'success') {
      status = 'success';
      scope.attr(root, 'data-mk-status', 'success');
      scope.attr(input, 'readonly', '');
      if (animate && live() && cells.filter((cell) => cell.shown).length > 1) fuse();
      else merge(true, animate);
      // Theme colour first (the fuse), then the verdict in green.
      if (animate && live()) verdictCall = keep(gsap.delayedCall(0.85, () => showVerdict(true)));
      else showVerdict(false);
      if (animate && live()) {
        keep(ringPulse(slots, 'color-mix(in srgb, var(--mk-otp-accent, var(--mk-accent)) 32%, transparent)'));
        keep(gsap.fromTo(slots, { scale: 1 }, { keyframes: { scale: [1, 1.035, 1] }, duration: 0.5, ease: EASE.pop, clearProps: 'scale,transform' }));
      }
    }
    paint();
    if (!quiet) announce();
  };

  const setValue = (next: string, notify = true) => {
    if (scope.disposed) return;
    if (pendingReset?.eventPhase === 0) pendingReset = null;
    const cleaned = clean(String(next));
    if (cleaned !== value) clearRejected();
    value = cleaned;
    render();
    if (notify) report();
    else reported = value;
  };

  // Typing during a reject takes over: the status goes back to idle at once.
  const edited = () => {
    if (status === 'error') setStatus('idle');
    clearRejected();
  };

  /**
   * A filled slot is held whole, as native one-time-code fields do: the caret
   * becomes a one-digit selection, so typing replaces that digit and Backspace or
   * Delete removes it (a bare caret before the first digit could delete nothing).
   * Past the last digit it is a plain caret.
   */
  const takeSlot = (index: number) => {
    if (!focused()) return;
    const at = Math.max(0, Math.min(index, value.length));
    if (at < value.length) input.setSelectionRange(at, at + 1);
    else input.setSelectionRange(value.length, value.length);
    paint();
  };
  const slotAt = (x: number) =>
    cells.findIndex((item) => {
      const box = item.el.getBoundingClientRect();
      return x >= box.left - 4 && x <= box.right + 4;
    });

  scope.on(input, 'input', (event) => {
    if ((event as InputEvent).isComposing) return;
    const raw = input.value;
    const at = input.selectionStart ?? raw.length;
    const caret = clean(raw.slice(0, at)).length;
    const type = (event as InputEvent).inputType ?? '';
    // A letter or symbol typed into a numeric code nudges the slot instead of landing.
    if (/[^0-9]/.test(raw.slice(0, at)) && type.startsWith('insert')) keep(shake(cells[Math.min(length - 1, caret)]?.el, 3));
    edited();
    setValue(raw);
    // Typing moves on to hold the next digit (to overwrite it); deleting leaves a caret.
    if (type.startsWith('insert')) takeSlot(caret);
    else input.setSelectionRange(caret, caret);
    paint();
  });
  scope.on(input, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    if (key.shiftKey || key.altKey || key.ctrlKey || key.metaKey || input.disabled || status === 'success') return;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    const held = end - start === 1;
    let to: number | null = null;
    if (key.key === 'ArrowLeft') to = held || start === end ? start - 1 : start;
    else if (key.key === 'ArrowRight') to = held ? start + 1 : end;
    else if (key.key === 'Home' || key.key === 'ArrowUp') to = 0;
    else if (key.key === 'End' || key.key === 'ArrowDown') to = value.length;
    if (to === null) return;
    key.preventDefault();
    takeSlot(Math.max(0, to));
  });
  scope.on(input, 'compositionend', () => {
    edited();
    setValue(input.value);
  });
  scope.on(input, 'paste', (event) => {
    if (input.readOnly || input.disabled) return;
    const text = (event as ClipboardEvent).clipboardData?.getData('text');
    if (text === undefined) return;
    event.preventDefault();
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    const inserted = clean(text);
    edited();
    setValue(value.slice(0, start) + inserted + value.slice(end));
    const caret = Math.min(length, start + inserted.length);
    input.setSelectionRange(caret, caret);
    paint();
  });
  // Pressing a slot squashes it (the click still places the native caret there).
  scope.on(input, 'pointerdown', (event) => {
    if (input.disabled || status === 'success') return;
    const x = (event as PointerEvent).clientX;
    const cell = cells.find((item) => {
      const box = item.el.getBoundingClientRect();
      return x >= box.left - 4 && x <= box.right + 4;
    });
    if (cell) keep(press(cell.el));
  });
  const refresh = () => render();
  scope.on(input, 'focus', refresh);
  scope.on(input, 'blur', refresh);
  scope.on(input, 'keyup', refresh);
  scope.on(input, 'click', (event) => {
    const index = slotAt((event as MouseEvent).clientX);
    if (index >= 0 && status !== 'success' && !input.disabled) takeSlot(index);
    else refresh();
  });
  scope.on(document, 'selectionchange', () => {
    if (focused()) render();
  });
  if (input.form)
    scope.on(input.form, 'reset', (event) => {
      render();
      pendingReset = event;
      scope.timeout(() => {
        if (pendingReset === event) render();
      }, 0);
    });

  scope.add(() => {
    rejecting?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
    for (const cell of cells) cell.motion?.kill();
    gsap.killTweensOf([slots, ...cells.map((cell) => cell.el), ...cells.map((cell) => cell.fill)]);
    gsap.set(slots, { clearProps: 'transform,scale' });
    slots.style.removeProperty(MERGE);
    if (!hadStyle.slots && slots.getAttribute('style') === '') slots.removeAttribute('style');
    slots.replaceChildren(...originalNodes);
    input.value = original;
  });

  render(false);
  const initial = options.status && STATUSES.includes(options.status) ? options.status : 'idle';
  if (initial !== 'idle') setStatus(initial, false, true);
  if (options.autoFocus && !input.disabled) input.focus({ preventScroll: true });

  return {
    setValue,
    setStatus: (next) => setStatus(next),
    focus: () => {
      if (!scope.disposed) input.focus();
    },
    get value() {
      return value;
    },
    get status() {
      return status;
    },
    destroy: () => scope.dispose(),
  };
}
