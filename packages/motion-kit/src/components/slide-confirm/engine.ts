import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { burst, press, shake } from '../../motion/micro';
import { ICON_PATHS } from '../icons';

/*
 * Slide to confirm ("Desliza para pagar"). A pill track with a round thumb and
 * a centred label with a shimmer. The thumb follows the pointer 1:1 (rubber at
 * the start), a tonal fill trails it and the label blurs away as it goes.
 * Released before `threshold` it springs back on the swatch curve
 * (.38,.49,0,1.5); past it, it snaps to the end and confirms: onConfirm (and
 * mk:confirm's detail.waitUntil) may return a promise, shown as a spinner and
 * `loadingLabel`; resolved → the success colour wipes the track (Melonmind wipe
 * .38,.49,0,1), a check draws itself, particles burst; rejected → the danger
 * tint, the error shake and `errorLabel`, then it resets. Without a promise the
 * success is immediate. The thumb is a focusable role="slider": arrows step it,
 * End, Enter and Space confirm (the thumb travels across), Home and Escape send
 * it back. State in [data-mk-state]: idle | dragging | loading | success | error.
 * Drawn from --mk-slide-p (0…1) on the root.
 */

export type SlideConfirmState = 'idle' | 'dragging' | 'loading' | 'success' | 'error';

export interface SlideConfirmOptions {
  /** Default "Desliza para pagar" (or the root's text). */
  label?: string;
  /** Default "Procesando…". */
  loadingLabel?: string;
  /** Default "Pagado". */
  successLabel?: string;
  /** Default "Pago rechazado". */
  errorLabel?: string;
  /** Progress (0…1) that confirms on release (default 0.9). */
  threshold?: number;
  /** Runs when it confirms; a promise keeps it loading until it settles (rejected = error). */
  onConfirm?: () => unknown;
  /** Back to the start after success, in ms (default 0 = stays confirmed). */
  resetAfter?: number;
  /** How long the error shows before it resets, in ms (default 1800). */
  errorDuration?: number;
  /** Particles on success (default true). */
  burst?: boolean;
  disabled?: boolean;
  /** Form name: a hidden input submits "confirmed" once it succeeded. */
  name?: string;
  /** Hidden description of the gesture for assistive tech. */
  hint?: string;
  /** Track height (number = px; default 60px). */
  height?: number | string;
  trackColor?: string;
  fillColor?: string;
  thumbColor?: string;
  iconColor?: string;
  successColor?: string;
  errorColor?: string;
  onStateChange?: (state: SlideConfirmState) => void;
}

export interface SlideConfirmInstance extends Instance {
  /** Back to the start (cancels a pending confirmation's outcome). */
  reset(): void;
  /** Confirm as if dragged to the end (the thumb travels across). */
  confirm(): void;
  readonly state: SlideConfirmState;
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const thenable = (value: unknown): value is PromiseLike<unknown> => !!value && typeof (value as PromiseLike<unknown>).then === 'function';
const length = (value: unknown) => {
  if (finite(value)) return `${value}px`;
  if (typeof value !== 'string' || !value.trim()) return null;
  return Number.isFinite(Number(value)) ? `${Number(value)}px` : value.trim();
};
const svg = (body: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  spinner: svg('<circle cx="12" cy="12" r="8.5" stroke-opacity=".25"/><path d="M20.5 12a8.5 8.5 0 0 0-8.5-8.5"/>'),
  check: svg(`<path d="${ICON_PATHS.check}" pathLength="1"/>`),
  error: svg(`<path d="${ICON_PATHS.close}"/>`),
} as const;
let sequence = 0;

export function createSlideConfirm(root: HTMLElement | null, options: SlideConfirmOptions = {}): SlideConfirmInstance {
  if (!root) return inert({ reset() {}, confirm() {}, state: 'idle' as SlideConfirmState });
  registerMotion();
  const scope = createScope();

  // Authored content steps aside (its text is the default label) and comes back on destroy.
  const authored = [...root.childNodes];
  const authoredText = root.textContent?.trim() ?? '';
  for (const node of authored) node.remove();
  scope.add(() => root.append(...authored));

  const labels = {
    idle: options.label ?? (authoredText || 'Desliza para pagar'),
    loading: options.loadingLabel ?? 'Procesando…',
    success: options.successLabel ?? 'Pagado',
    error: options.errorLabel ?? 'Pago rechazado',
  };
  const threshold = finite(options.threshold) ? clamp(options.threshold, 0.05, 1) : 0.9;
  const resetAfter = finite(options.resetAfter) ? Math.max(0, options.resetAfter) : 0;
  const errorDuration = finite(options.errorDuration) ? Math.max(0, options.errorDuration) : 1800;
  const disabled = options.disabled === true;

  // CSS variables written on the root; destroy removes exactly these.
  const originalStyle = root.getAttribute('style');
  const vars = new Set<string>();
  const setVar = (name: string, value: string) => {
    vars.add(name);
    root.style.setProperty(name, value);
  };
  scope.add(() => {
    for (const name of vars) root.style.removeProperty(name);
    const probe = document.createElement('span');
    if (originalStyle !== null) probe.setAttribute('style', originalStyle);
    if (probe.style.cssText === root.style.cssText) {
      if (originalStyle === null) root.removeAttribute('style');
      else root.setAttribute('style', originalStyle);
    }
  });
  const colours: Array<[string, unknown]> = [
    ['--mk-slide-track', options.trackColor],
    ['--mk-slide-fill', options.fillColor],
    ['--mk-slide-thumb', options.thumbColor],
    ['--mk-slide-icon', options.iconColor],
    ['--mk-slide-success', options.successColor],
    ['--mk-slide-error', options.errorColor],
  ];
  for (const [name, value] of colours) if (typeof value === 'string' && value.trim()) setVar(name, value.trim());
  const height = length(options.height);
  if (height) setVar('--mk-slide-height', height);

  const made: Element[] = [];
  const part = <K extends keyof HTMLElementTagNameMap>(tag: K, name: string, parent: Element = root) => {
    const element = document.createElement(tag);
    element.dataset.mkPart = name;
    parent.append(element);
    made.push(element);
    return element;
  };
  scope.add(() => made.forEach((element) => element.remove()));

  const fill = part('span', 'fill');
  const sweep = part('span', 'sweep');
  const labelBox = part('span', 'label');
  const text = part('span', 'text', labelBox);
  text.textContent = labels.idle;
  const thumb = part('span', 'thumb');
  for (const [name, markup] of Object.entries(ICONS)) {
    const icon = document.createElement('span');
    icon.dataset.mkIcon = name;
    icon.innerHTML = markup;
    thumb.append(icon);
  }
  const spark = part('span', 'spark');
  for (const element of [fill, sweep, labelBox, spark]) element.setAttribute('aria-hidden', 'true');
  const hint = part('span', 'hint');
  hint.className = 'mk-sr-only';
  hint.id = `mk-slide-confirm-${++sequence}`;
  hint.textContent = options.hint ?? 'Arrastra el control hasta el final, o pulsa Intro, para confirmar.';
  const live = part('span', 'live');
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  const hidden = options.name ? part('input', 'value') : null;
  if (hidden) {
    hidden.type = 'hidden';
    hidden.name = options.name!;
    hidden.value = '';
  }

  thumb.setAttribute('role', 'slider');
  thumb.setAttribute('tabindex', disabled ? '-1' : '0');
  thumb.setAttribute('aria-label', labels.idle);
  thumb.setAttribute('aria-valuemin', '0');
  thumb.setAttribute('aria-valuemax', '100');
  thumb.setAttribute('aria-describedby', hint.id);
  if (disabled) thumb.setAttribute('aria-disabled', 'true');
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-state', 'idle');
  if (disabled) scope.attr(root, 'data-mk-disabled', '');
  scope.attr(root, 'data-mk-armed', null);
  scope.attr(root, 'data-mk-focus', null);

  let state: SlideConfirmState = 'idle';
  let token = 0;
  const shown = { p: 0 };
  let valueNow = -1;
  const describe = () => {
    const now = Math.round(clamp(shown.p, 0, 1) * 100);
    if (now !== valueNow) {
      valueNow = now;
      thumb.setAttribute('aria-valuenow', String(now));
    }
    thumb.setAttribute('aria-valuetext', state === 'idle' || state === 'dragging' ? `${labels.idle}: ${now} %` : labels[state]);
  };
  const draw = () => {
    setVar('--mk-slide-p', shown.p.toFixed(4));
    const armed = state === 'dragging' && shown.p >= threshold;
    if (root.hasAttribute('data-mk-armed') !== armed) root.toggleAttribute('data-mk-armed', armed);
    describe();
  };

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return null;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
    return animation;
  };
  let glide: gsap.core.Animation | null = null;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  scope.add(() => {
    for (const id of timers) clearTimeout(id);
    timers.clear();
    glide?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf([shown, root, text, sweep, thumb]);
    gsap.set([root, thumb], { clearProps: 'transform,scale,x' });
  });

  /** Move the thumb: at once, or on a tween that later moves interrupt. */
  let goal = 0;
  const moveTo = (p: number, duration = 0, ease: string = EASE.swatch) => {
    glide?.kill();
    glide = null;
    goal = p;
    if (!duration || reduced()) {
      shown.p = p;
      draw();
      return;
    }
    glide = gsap.to(shown, { p, duration, ease, onUpdate: draw });
  };

  const setState = (next: SlideConfirmState) => {
    if (state === next) return;
    state = next;
    root.setAttribute('data-mk-state', next);
    const busy = next === 'loading' || next === 'success';
    if (busy) thumb.setAttribute('aria-readonly', 'true');
    else thumb.removeAttribute('aria-readonly');
    draw();
    options.onStateChange?.(next);
  };

  /** The label changes with a short blur (hold-confirm's swap). */
  const swap = (next: string) => {
    if (text.textContent === next) return;
    gsap.killTweensOf(text);
    if (reduced()) {
      text.textContent = next;
      return;
    }
    keep(
      gsap
        .timeline()
        .to(text, { opacity: 0, filter: 'blur(6px)', y: -4, duration: 0.12, ease: 'power2.in' })
        .call(() => {
          text.textContent = next;
        })
        .fromTo(text, { opacity: 0, filter: 'blur(6px)', y: 4 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.3, ease: EASE.pop, clearProps: 'opacity,filter,transform' }),
    );
  };
  const announce = (message: string) => {
    live.textContent = '';
    // A fresh node reads even when the same message repeats.
    later(() => {
      live.textContent = message;
    }, 30);
  };

  const sweepIn = (tone: 'success' | 'error', delay: number) => {
    gsap.killTweensOf(sweep);
    sweep.setAttribute('data-mk-tone', tone);
    if (reduced()) {
      gsap.set(sweep, { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 999px)' });
      return;
    }
    if (tone === 'error') keep(gsap.fromTo(sweep, { opacity: 0, clipPath: 'inset(0% 0% 0% 0% round 999px)' }, { opacity: 1, duration: 0.25, delay, ease: 'power2.out' }));
    else
      keep(
        gsap.fromTo(
          sweep,
          { opacity: 1, clipPath: 'inset(0% 100% 0% 0% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 999px)', duration: 0.6, delay, ease: EASE.wipe },
        ),
      );
  };
  const sweepOut = () => {
    gsap.killTweensOf(sweep);
    if (reduced()) gsap.set(sweep, { opacity: 0 });
    else keep(gsap.to(sweep, { opacity: 0, duration: 0.35, ease: 'power2.out' }));
  };

  /** Seconds until the thumb lands where it is going. */
  const landing = () => (glide && glide.isActive() ? glide.duration() - glide.time() : 0);

  const succeed = (id: number) => {
    if (id !== token || scope.disposed) return;
    setState('success');
    if (hidden) hidden.value = 'confirmed';
    const delay = landing() * 0.6;
    swap(labels.success);
    announce(labels.success);
    sweepIn('success', delay);
    const path = thumb.querySelector('[data-mk-icon="check"] path');
    if (path && !reduced()) keep(gsap.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, delay: delay + 0.12, ease: 'power2.out' }));
    keep(gsap.delayedCall(delay, () => {
      keep(press(thumb));
      if (options.burst !== false) keep(burst(spark, { count: 9, distance: 38, colors: ['var(--mk-slide-success)', 'var(--mk-muted)'] }));
    }));
    root.dispatchEvent(new CustomEvent('mk:success', { bubbles: true }));
    if (resetAfter) later(() => id === token && reset(), resetAfter);
  };

  const fail = (id: number, reason: unknown) => {
    if (id !== token || scope.disposed) return;
    setState('error');
    swap(labels.error);
    announce(labels.error);
    const delay = landing();
    sweepIn('error', delay * 0.5);
    keep(gsap.delayedCall(delay, () => keep(shake(root, 6))));
    root.dispatchEvent(new CustomEvent('mk:error', { bubbles: true, detail: { reason } }));
    later(() => id === token && reset(), errorDuration + delay * 1000);
  };

  /** Past the threshold (or End / Enter): land at the end and run the confirmation. */
  const run = (travel: 'snap' | 'across') => {
    if (disabled || state === 'loading' || state === 'success' || scope.disposed) return;
    const id = ++token;
    if (travel === 'across') {
      keep(press(thumb));
      moveTo(1, 0.6, EASE.wipe);
    } else moveTo(1, 0.32, EASE.swatch);
    const waits: PromiseLike<unknown>[] = [];
    let error: { reason: unknown } | null = null;
    try {
      const result = options.onConfirm?.();
      if (thenable(result)) waits.push(result);
    } catch (reason) {
      error = { reason };
    }
    root.dispatchEvent(
      new CustomEvent('mk:confirm', {
        bubbles: true,
        detail: {
          waitUntil: (work: unknown) => {
            if (thenable(work)) waits.push(work);
          },
        },
      }),
    );
    if (error) return fail(id, error.reason);
    if (!waits.length) return succeed(id);
    setState('loading');
    swap(labels.loading);
    announce(labels.loading);
    Promise.all(waits).then(
      () => succeed(id),
      (reason) => fail(id, reason),
    );
  };

  function reset() {
    if (scope.disposed) return;
    token++;
    const was = state;
    setState('idle');
    if (hidden) hidden.value = '';
    swap(labels.idle);
    if (was === 'success' || was === 'error' || was === 'loading') sweepOut();
    moveTo(0, 0.6, EASE.swatch);
    if (was !== 'idle' && was !== 'dragging') root!.dispatchEvent(new CustomEvent('mk:reset', { bubbles: true }));
  }

  // Pointer: the thumb is grabbed and captured; a tap on the track hints at the gesture.
  let drag: { id: number; offset: number; left: number; span: number } | null = null;
  let pointerFocus = false;
  const geometry = () => {
    const box = root.getBoundingClientRect();
    const knob = thumb.getBoundingClientRect();
    const inset = knob.top - box.top;
    return { left: box.left + inset, span: Math.max(1, box.width - knob.width - inset * 2) };
  };
  const grabScale = (on: boolean) => {
    if (reduced()) return;
    keep(gsap.to(thumb, { scale: on ? 0.92 : 1, duration: on ? 0.15 : 0.5, ease: on ? 'power2.out' : EASE.click, overwrite: 'auto' }));
  };
  scope.on(thumb, 'pointerdown', (event) => {
    const down = event as PointerEvent;
    if (disabled || down.button !== 0 || drag || (state !== 'idle' && state !== 'dragging')) return;
    down.preventDefault();
    down.stopPropagation();
    pointerFocus = true;
    thumb.focus({ preventScroll: true });
    pointerFocus = false;
    root.removeAttribute('data-mk-focus');
    try {
      thumb.setPointerCapture(down.pointerId);
    } catch {
      // Synthetic events have no active pointer to capture.
    }
    glide?.kill();
    glide = null;
    const { left, span } = geometry();
    const knob = thumb.getBoundingClientRect();
    drag = { id: down.pointerId, offset: down.clientX - knob.left, left, span };
    setState('dragging');
    grabScale(true);
  });
  scope.on(thumb, 'pointermove', (event) => {
    const move = event as PointerEvent;
    if (!drag || move.pointerId !== drag.id) return;
    const px = move.clientX - drag.offset - drag.left;
    // Rubber before the start and a little past the end.
    const at = px < 0 ? -14 * (1 - Math.exp(px / 14)) : px > drag.span ? drag.span + 6 * (1 - Math.exp(-(px - drag.span) / 6)) : px;
    shown.p = at / drag.span;
    draw();
  });
  const release = (event: Event) => {
    const up = event as PointerEvent;
    if (!drag || up.pointerId !== drag.id) return;
    const id = drag.id;
    drag = null;
    try {
      if (thumb.hasPointerCapture?.(id)) thumb.releasePointerCapture(id);
    } catch {
      // Already released.
    }
    grabScale(false);
    root.removeAttribute('data-mk-armed');
    if (up.type !== 'pointercancel' && shown.p >= threshold) run('snap');
    else {
      setState('idle');
      moveTo(0, 0.55, EASE.swatch);
    }
  };
  scope.on(thumb, 'pointerup', release);
  scope.on(thumb, 'pointercancel', release);
  scope.on(thumb, 'lostpointercapture', release);
  scope.add(() => {
    if (drag) {
      try {
        if (thumb.hasPointerCapture?.(drag.id)) thumb.releasePointerCapture(drag.id);
      } catch {
        // Already released.
      }
    }
    drag = null;
  });
  scope.on(root, 'pointerdown', (event) => {
    const down = event as PointerEvent;
    if (disabled || down.button !== 0 || state !== 'idle' || glide?.isActive() || reduced()) return;
    // A tap on the track: the thumb leans forward and back, showing the way.
    goal = 0;
    glide = gsap.timeline({ onUpdate: draw }).to(shown, { p: 0.1, duration: 0.18, ease: 'power2.out' }).to(shown, { p: 0, duration: 0.6, ease: EASE.swatch });
    keep(press(thumb));
  });

  // Keyboard on the thumb.
  scope.on(thumb, 'focus', () => {
    if (!pointerFocus && thumb.matches(':focus-visible')) root.setAttribute('data-mk-focus', '');
  });
  scope.on(thumb, 'blur', () => {
    root.removeAttribute('data-mk-focus');
    // Part of the way with the keys and left: it goes back.
    if (state === 'idle' && shown.p > 0 && !drag) moveTo(0, 0.55, EASE.swatch);
  });
  scope.on(thumb, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    const keys = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Enter', ' ', 'Escape'];
    if (!keys.includes(key.key)) return;
    if (key.key !== 'Escape' || shown.p > 0) key.preventDefault();
    root.setAttribute('data-mk-focus', '');
    if (disabled || state !== 'idle' || key.repeat && (key.key === 'Enter' || key.key === ' ')) return;
    const from = clamp(glide?.isActive() ? goal : shown.p, 0, 1);
    if (key.key === 'Enter' || key.key === ' ' || key.key === 'End') return run('across');
    if (key.key === 'Home' || key.key === 'Escape') return moveTo(0, 0.45, EASE.swatch);
    const delta = key.key === 'PageUp' ? 0.5 : key.key === 'PageDown' ? -0.5 : key.key === 'ArrowRight' || key.key === 'ArrowUp' ? 0.25 : -0.25;
    const next = clamp(Math.round((from + delta) * 4) / 4, 0, 1);
    if (next >= 1) return run('across');
    moveTo(next, 0.4, EASE.swatch);
  });

  draw();

  return {
    reset,
    confirm: () => run('across'),
    get state() {
      return state;
    },
    destroy: () => scope.dispose(),
  };
}
