import { gsap, ELASTIC, ScrollTrigger, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';

/* Elastic scale-in for a single element (spencergabor.com project images, scale .7 → 1). */

export interface PopOptions {
  scale?: number;
  duration?: number;
  delay?: number;
  trigger?: 'scroll' | 'load' | 'manual';
  start?: string;
}

export interface PopInstance extends Instance {
  play(): void;
}

export function createPop(el: HTMLElement | null, options: PopOptions = {}): PopInstance {
  if (!el) {
    warnOnce('pop: missing element');
    return inert({ play() {} });
  }
  registerMotion();
  const { scale = 0.7, duration = 1.1, delay = 0, trigger = 'scroll', start = 'top 85%' } = options;
  const animate = entrances();
  const ctx = gsap.context(() => {});
  let played = !animate;

  const play = () => {
    if (played) return;
    played = true;
    ctx.add(() => gsap.to(el, { scale: 1, autoAlpha: 1, duration, delay, ease: ELASTIC }));
  };

  if (animate) {
    ctx.add(() => {
      gsap.set(el, { scale, autoAlpha: 0 });
      if (trigger === 'load') play();
      else if (trigger !== 'manual') ScrollTrigger.create({ trigger: el, start, end: 'max', once: true, onEnter: play });
    });
  }
  el.dataset.mkReady = '';

  return {
    play,
    destroy() {
      ctx.revert();
      delete el.dataset.mkReady;
    },
  };
}
