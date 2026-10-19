import { gsap, ScrollTrigger, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';
import { TIMING } from '../../core/timing';
import { countTo } from '../../motion/count';

/* Stepbro's animated number: counts to its value with `numberSoft` (0.6 s), from the value shown. */

export interface CounterOptions {
  /** Final value. Default: the number written in the element. */
  to?: number;
  from?: number;
  duration?: number;
  decimals?: number;
  /** Intl locale for grouping and decimals. Default: the browser's. */
  locale?: string;
  prefix?: string;
  suffix?: string;
  trigger?: 'scroll' | 'load' | 'manual';
  start?: string;
}

export interface CounterInstance extends Instance {
  /** Count from the start value to `to`. */
  play(): void;
  /** Count from the value shown to `value`. */
  set(value: number): void;
}

export function createCounter(el: HTMLElement | null, options: CounterOptions = {}): CounterInstance {
  if (!el) {
    warnOnce('counter: missing element');
    return inert({ play() {}, set() {} });
  }
  registerMotion();
  const original = el.textContent ?? '';
  const parsed = Number(original.replace(/[^\d.-]/g, ''));
  const {
    to = Number.isFinite(parsed) ? parsed : 0,
    from = 0,
    duration = TIMING.number,
    decimals = 0,
    locale,
    prefix = '',
    suffix = '',
    trigger = 'scroll',
    start = 'top 90%',
  } = options;
  const format = (value: number) =>
    prefix + value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  const ctx = gsap.context(() => {});
  let played = false;

  const play = () => {
    if (played) return;
    played = true;
    ctx.add(() => countTo(el, to, { from, duration, format }));
  };

  if (entrances()) {
    el.textContent = format(from);
    ctx.add(() => {
      if (trigger === 'load') play();
      else if (trigger !== 'manual') ScrollTrigger.create({ trigger: el, start, end: 'max', once: true, onEnter: play });
    });
  } else {
    played = true;
    el.textContent = format(to);
  }
  el.dataset.mkReady = '';

  return {
    play,
    set(value: number) {
      played = true;
      ctx.add(() => countTo(el, value, { duration, format }));
    },
    destroy() {
      ctx.revert();
      el.textContent = original;
      delete el.dataset.mkReady;
    },
  };
}
