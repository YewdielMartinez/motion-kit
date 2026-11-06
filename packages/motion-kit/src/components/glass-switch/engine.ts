import { gsap, EASE, ELASTIC, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { createLiquidGlass, type LiquidGlassInstance } from '../liquid-glass/engine';

/*
 * Glass switch: a native <input type="checkbox" role="switch"> (forms, label,
 * Space, screen readers) drawn as a glass track with a liquid thumb. One value
 * drives the drawing, --mk-glass-switch-p (0 off → 1 on): the thumb's place,
 * the accent fill and, for icons="theme", the sun → moon morph (rotate, scale,
 * blur crossfade) and the day → night tone.
 *
 * Toggling glides the thumb on the swatch curve (.38,.49,0,1.5, it overshoots)
 * while it stretches (×1.35 wide, .88 tall in .14 s) and settles back on an
 * elastic. Pressing lifts it: it widens (×1.3, ×1.12), and its solid body melts into a
 * refracting liquid-glass lens (liquid-glass engine) over the track. Dragging
 * follows the pointer at once (capture, a little rubber band past the ends,
 * stretch from the speed); releasing decides by position + velocity. A press
 * without movement is a click. Reduced motion: no glide, stretch or lift
 * animation; every function stays.
 */

export interface GlassSwitchOptions {
  checked?: boolean;
  /** Form name of the checkbox. */
  name?: string;
  /** Submitted value (default 'on'). */
  value?: string;
  /** Accessible name when no <label> names it. */
  label?: string;
  disabled?: boolean;
  required?: boolean;
  /** Default 'md' (56 × 32). */
  size?: 'sm' | 'md' | 'lg';
  /** 'theme': a sun in the thumb when off, a moon when on, and a day/night track. */
  icons?: 'none' | 'theme';
  /** The thumb stays solid when pressed (no glass lens). */
  solid?: boolean;
  /** Glide duration in seconds (default 0.5). */
  duration?: number;
  onChange?: (checked: boolean) => void;
}

export interface GlassSwitchInstance extends Instance {
  /** Set the state; `notify` dispatches change + mk:change (default false). */
  setChecked(checked: boolean, notify?: boolean): void;
  toggle(notify?: boolean): void;
  readonly checked: boolean;
  readonly input: HTMLInputElement | null;
}

const SVG = 'http://www.w3.org/2000/svg';
const SUN = 'M12 16.2a4.2 4.2 0 100-8.4 4.2 4.2 0 000 8.4zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4';
const MOON = 'M20.2 14.6A8.6 8.6 0 019.4 3.8a8.6 8.6 0 1010.8 10.8z';
const SIZES = ['sm', 'md', 'lg'] as const;
let sequence = 0;

const icon = (name: 'sun' | 'moon', path: string) => {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', name === 'moon' ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.dataset.mkGlassSwitchIcon = name;
  const shape = document.createElementNS(SVG, 'path');
  shape.setAttribute('d', path);
  svg.append(shape);
  return svg;
};

/** Where a released thumb lands: its position plus a little of its speed (p per second). */
export function settleChecked(position: number, velocity: number) {
  return position + velocity * 0.12 >= 0.5;
}

/** Rubber band past the ends: a quarter of the overshoot, at most 0.12. */
export function rubberBand(raw: number) {
  if (raw < 0) return Math.max(-0.12, raw * 0.25);
  if (raw > 1) return Math.min(1.12, 1 + (raw - 1) * 0.25);
  return raw;
}

export function createGlassSwitch(root: HTMLElement | null, options: GlassSwitchOptions = {}): GlassSwitchInstance {
  if (!root) {
    warnOnce('glass-switch: missing root');
    return inert({ setChecked() {}, toggle() {}, checked: false, input: null });
  }
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });
  scope.attr(root, 'style', root.getAttribute('style'));

  // The checkbox: the authored one, or a new one at the start.
  const made: Element[] = [];
  scope.add(() => made.forEach((node) => node.remove()));
  let input = root.querySelector<HTMLInputElement>('input[type="checkbox"]');
  if (!input) {
    input = document.createElement('input');
    input.type = 'checkbox';
    root.prepend(input);
    made.push(input);
  }
  const box = input;
  const authoredChecked = box.checked;
  scope.add(() => {
    if (box.isConnected) box.checked = authoredChecked;
  });
  scope.attr(box, 'role', 'switch');
  scope.attr(box, 'data-mk-glass-switch-input', '');
  if (options.name !== undefined) scope.attr(box, 'name', options.name);
  if (options.value !== undefined) scope.attr(box, 'value', options.value);
  if (options.disabled) scope.attr(box, 'disabled', '');
  if (options.required) scope.attr(box, 'required', '');
  if (options.checked !== undefined) box.checked = options.checked;
  // A name for the switch when no <label> gives one.
  const labelled = box.labels?.length || box.hasAttribute('aria-label') || box.hasAttribute('aria-labelledby');
  if (!labelled) {
    const text = options.label ?? root.textContent?.trim();
    if (text) scope.attr(box, 'aria-label', text);
  } else if (options.label && !box.hasAttribute('aria-label')) scope.attr(box, 'aria-label', options.label);
  if (!box.id) scope.attr(box, 'id', `mk-glass-switch-${++sequence}`);

  const size = SIZES.includes(options.size as never) ? options.size! : 'md';
  const theme = options.icons === 'theme';
  scope.attr(root, 'data-mk-size', size);
  scope.attr(root, 'data-mk-icons', theme ? 'theme' : null);
  scope.attr(root, 'data-mk-pressed', null);
  scope.attr(root, 'data-mk-ready', '');

  // Track > fill + thumb (> icons). An authored [data-mk-glass-switch-track] keeps its place.
  let track = root.querySelector<HTMLElement>('[data-mk-glass-switch-track]');
  if (!track) {
    track = document.createElement('span');
    track.dataset.mkGlassSwitchTrack = '';
    root.append(track);
    made.push(track);
  }
  const rail = track;
  scope.attr(rail, 'aria-hidden', 'true');
  const fill = document.createElement('span');
  fill.dataset.mkGlassSwitchFill = '';
  const thumb = document.createElement('span');
  thumb.dataset.mkGlassSwitchThumb = '';
  if (theme) thumb.append(icon('sun', SUN), icon('moon', MOON));
  rail.append(fill, thumb);
  made.push(fill, thumb);

  // The thumb becomes a refracting lens while it is held.
  let lens: LiquidGlassInstance | null = null;
  if (!options.solid) {
    lens = createLiquidGlass(thumb, { thickness: 18, bezel: 14, ior: 1.7, blur: 0.4, specularOpacity: 0.85, specularSaturation: 6 });
    scope.add(() => lens?.destroy());
  }

  const duration = typeof options.duration === 'number' && options.duration >= 0 ? options.duration : 0.5;
  const state = { p: box.checked ? 1 : 0 };
  const paint = () => root.style.setProperty('--mk-glass-switch-p', String(Number(state.p.toFixed(4))));
  let glide: gsap.core.Tween | null = null;
  let held = false;
  /*
   * Squash and stretch go through the independent `scale` property, never through
   * GSAP's scale tweens: those write `transform` plus `translate: none` inline,
   * which cancelled the CSS translate that places the thumb, so it stayed put until
   * the wobble ended (~0.9 s) and then jumped.
   */
  const shape = { x: 1, y: 1 };
  const drawShape = () => {
    if (Math.abs(shape.x - 1) < 0.001 && Math.abs(shape.y - 1) < 0.001) thumb.style.removeProperty('scale');
    else thumb.style.scale = `${shape.x.toFixed(4)} ${shape.y.toFixed(4)}`;
  };
  const squash = (x: number, y: number, vars: gsap.TweenVars) => gsap.to(shape, { x, y, ...vars, onUpdate: drawShape, onComplete: drawShape });
  scope.add(() => {
    glide?.kill();
    gsap.killTweensOf(shape);
    gsap.killTweensOf(thumb);
  });

  /** Thumb back to the checkbox's state. */
  const sync = (animate: boolean) => {
    const to = box.checked ? 1 : 0;
    glide?.kill();
    root.toggleAttribute('data-mk-checked', box.checked);
    if (!animate || reduced() || Math.abs(state.p - to) < 0.001) {
      state.p = to;
      paint();
      return;
    }
    const distance = Math.abs(to - state.p);
    glide = gsap.to(state, { p: to, duration: duration * (0.6 + 0.4 * Math.min(1, distance)), ease: EASE.swatch, onUpdate: paint });
    keep(glide);
    if (held || distance < 0.2) return;
    // Liquid: it stretches as it sets off, then settles with a wobble.
    gsap.killTweensOf(shape);
    keep(
      gsap
        .timeline({ onUpdate: drawShape, onComplete: drawShape })
        .to(shape, { x: 1.35, y: 0.88, duration: 0.14, ease: 'power2.out' })
        .to(shape, { x: 1, y: 1, duration: 0.75, ease: ELASTIC }),
    );
  };
  root.toggleAttribute('data-mk-checked', box.checked);
  scope.add(() => root.removeAttribute('data-mk-checked'));
  paint();

  const emit = () => {
    options.onChange?.(box.checked);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { checked: box.checked } }));
  };
  scope.on(box, 'change', () => {
    sync(true);
    emit();
  });

  /** Press: the thumb widens and turns to glass; release: back, with a wobble. */
  const lift = (on: boolean) => {
    held = on;
    root.toggleAttribute('data-mk-pressed', on);
    if (reduced()) return;
    gsap.killTweensOf(shape);
    keep(on ? squash(1.3, 1.12, { duration: 0.3, ease: EASE.click }) : squash(1, 1, { duration: 0.8, ease: ELASTIC }));
  };

  // Clicks: a <label> toggles natively; any other root forwards clicks to the checkbox.
  let swallow = false;
  scope.on(
    root,
    'click',
    (event) => {
      const target = event.target as Node;
      if (swallow) {
        // The release of a drag already decided.
        swallow = false;
        if (target !== box) event.preventDefault();
        return;
      }
      if (target === box || box.disabled) return;
      const native = [...(box.labels ?? [])].some((label) => label.contains(target));
      if (!native && root.contains(target)) box.click();
    },
    true,
  );

  // Dragging the thumb (or the track).
  let drag: { pointer: number; startX: number; startP: number; travel: number; moved: boolean; lastX: number; lastT: number; velocity: number } | null = null;
  const travel = () => {
    const styles = getComputedStyle(rail);
    const pad = Number.parseFloat(styles.getPropertyValue('--mk-glass-switch-pad')) || 0;
    return Math.max(1, rail.clientWidth - thumb.offsetWidth - pad * 2);
  };
  const release = (event: PointerEvent, cancelled: boolean) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const was = drag;
    drag = null;
    if (rail.hasPointerCapture?.(event.pointerId)) rail.releasePointerCapture(event.pointerId);
    lift(false);
    if (!was.moved) {
      // A plain press: the click that follows toggles.
      if (cancelled) sync(true);
      return;
    }
    swallow = !cancelled;
    const next = cancelled ? box.checked : settleChecked(state.p, was.velocity);
    if (next !== box.checked) {
      box.checked = next;
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.dispatchEvent(new Event('change', { bubbles: true }));
    } else sync(true);
  };
  scope.on(rail, 'pointerdown', (event) => {
    const e = event as PointerEvent;
    if (box.disabled || e.button !== 0 || drag) return;
    swallow = false;
    glide?.kill();
    drag = { pointer: e.pointerId, startX: e.clientX, startP: state.p, travel: travel(), moved: false, lastX: e.clientX, lastT: e.timeStamp, velocity: 0 };
    rail.setPointerCapture?.(e.pointerId);
    lift(true);
  });
  scope.on(rail, 'pointermove', (event) => {
    const e = event as PointerEvent;
    if (!drag || e.pointerId !== drag.pointer) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < 3) return;
    drag.moved = true;
    const rtl = getComputedStyle(root).direction === 'rtl' ? -1 : 1;
    state.p = rubberBand(drag.startP + (rtl * dx) / drag.travel);
    paint();
    const dt = Math.max(1, e.timeStamp - drag.lastT) / 1000;
    const v = (rtl * (e.clientX - drag.lastX)) / drag.travel / dt;
    drag.velocity = drag.velocity * 0.6 + v * 0.4;
    drag.lastX = e.clientX;
    drag.lastT = e.timeStamp;
    if (!reduced()) keep(squash(1.3 * (1 + Math.min(0.22, Math.abs(drag.velocity) * 0.05)), 1.12 * (1 - Math.min(0.08, Math.abs(drag.velocity) * 0.02)), { duration: 0.18, ease: 'power3.out', overwrite: 'auto' }));
  });
  scope.on(rail, 'pointerup', (event) => release(event as PointerEvent, false));
  scope.on(rail, 'pointercancel', (event) => release(event as PointerEvent, true));
  scope.on(rail, 'lostpointercapture', (event) => release(event as PointerEvent, false));
  scope.add(() => {
    if (drag && rail.hasPointerCapture?.(drag.pointer)) rail.releasePointerCapture(drag.pointer);
    drag = null;
  });
  // Keyboard presses squash it too (Space toggles natively on keyup).
  scope.on(box, 'keydown', (event) => {
    if ((event as KeyboardEvent).key === ' ' && !(event as KeyboardEvent).repeat && !box.disabled && !drag) lift(true);
  });
  scope.on(box, 'keyup', (event) => {
    if ((event as KeyboardEvent).key === ' ' && held && !drag) lift(false);
  });
  scope.on(box, 'blur', () => {
    if (held && !drag) lift(false);
  });

  const setChecked = (next: boolean, notify = false) => {
    if (scope.disposed || next === box.checked) return;
    box.checked = next;
    if (notify) {
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.dispatchEvent(new Event('change', { bubbles: true }));
    } else sync(true);
  };

  return {
    setChecked,
    toggle: (notify = true) => setChecked(!box.checked, notify),
    get checked() {
      return box.checked;
    },
    get input() {
      return box;
    },
    destroy: () => scope.dispose(),
  };
}
