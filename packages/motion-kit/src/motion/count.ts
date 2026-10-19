import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';
import { requestFrame } from '../core/frame';

/*
 * Numbers that count to their new value: Stepbro's animated number (`numberSoft`,
 * 0.6 s; 0.7 s on prices) and the onboarding's revealed balance (rAF, 0.9 s,
 * ease-out cubic). Both continue from the value currently shown.
 */

export type NumberFormat = (value: number) => string;
export interface CountOptions {
  /** Start value. Default: the last value counted on this element, else the number in its text. */
  from?: number;
  duration?: number;
  format?: NumberFormat;
}

const shown = new WeakMap<Element, number>();
const tweens = new WeakMap<Element, gsap.core.Tween>();
const frames = new WeakMap<Element, () => void>();
const defaultFormat: NumberFormat = (value) => String(Math.round(value));

function current(el: Element): number {
  const known = shown.get(el);
  if (known !== undefined) return known;
  const parsed = Number((el.textContent ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Tween a plain number (no DOM): `onUpdate` gets each value. Reduced motion jumps to `to`. */
export function tweenNumber(from: number, to: number, onUpdate: (value: number) => void, { duration = TIMING.number }: { duration?: number } = {}) {
  registerMotion();
  if (from === to || reduced()) {
    onUpdate(to);
    return null;
  }
  const state = { value: from };
  return gsap.to(state, { value: to, duration, ease: EASE.flow, onUpdate: () => onUpdate(state.value), onComplete: () => onUpdate(to) });
}

export function countTo(el: HTMLElement, to: number, { from, duration = TIMING.number, format = defaultFormat }: CountOptions = {}) {
  registerMotion();
  tweens.get(el)?.kill();
  const start = from ?? current(el);
  const write = (value: number) => {
    shown.set(el, value);
    el.textContent = format(value);
  };
  if (start === to || reduced()) {
    write(to);
    return null;
  }
  const state = { value: start };
  const tween = gsap.to(state, {
    value: to,
    duration,
    ease: EASE.flow,
    onUpdate: () => write(state.value),
    onComplete: () => {
      write(to);
      tweens.delete(el);
    },
  });
  tweens.set(el, tween);
  return tween;
}

/** Count with requestAnimationFrame and ease-out cubic. Returns a cancel function. */
export function revealCounter(el: HTMLElement, to: number, { from, duration = TIMING.revealCounter, format = defaultFormat }: CountOptions = {}) {
  frames.get(el)?.();
  const start = from ?? current(el);
  const write = (value: number) => {
    shown.set(el, value);
    el.textContent = format(value);
  };
  if (start === to || reduced()) {
    write(to);
    return () => {};
  }
  let began: number | null = null;
  let cancel = () => {};
  const step = (time: number) => {
    began ??= time;
    const progress = Math.min(1, (time - began) / (duration * 1000));
    write(start + (to - start) * (1 - (1 - progress) ** 3));
    if (progress < 1) cancel = requestFrame(step);
    else frames.delete(el);
  };
  cancel = requestFrame(step);
  const stop = () => cancel();
  frames.set(el, stop);
  return stop;
}
