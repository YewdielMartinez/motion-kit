import { gsap, EASE, ScrollTrigger, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';

/* Stepbro flowIn: children drop in from 20 px above, blurred 16 px, 0.5 s, 50 ms apart. */

export interface FlowOptions {
  y?: number;
  blur?: number;
  duration?: number;
  stagger?: number;
  delay?: number;
  trigger?: 'scroll' | 'load' | 'manual';
  start?: string;
}

export interface FlowInstance extends Instance {
  play(): void;
}

/** One-off flowIn for any targets (no setup, no cleanup). */
export function flowIn(targets: gsap.TweenTarget, options: Omit<FlowOptions, 'trigger' | 'start'> = {}) {
  registerMotion();
  const { y = 20, blur = 16, duration = 0.5, stagger = 0.05, delay = 0 } = options;
  return gsap.fromTo(
    targets,
    { y: -y, autoAlpha: 0, filter: `blur(${blur}px)` },
    {
      y: 0,
      autoAlpha: 1,
      filter: 'blur(0px)',
      duration,
      stagger,
      delay,
      ease: EASE.flow,
      clearProps: 'transform,filter,opacity,visibility',
    },
  );
}

/** Flow the container's children in, on scroll by default. */
export function createFlow(container: HTMLElement | null, options: FlowOptions = {}): FlowInstance {
  if (!container) {
    warnOnce('flow: missing container');
    return inert({ play() {} });
  }
  registerMotion();
  const children = [...container.children] as HTMLElement[];
  const animate = entrances() && children.length > 0;
  const ctx = gsap.context(() => {});
  let played = !animate;

  const play = () => {
    if (played) return;
    played = true;
    ctx.add(() => flowIn(children, options));
  };

  if (animate) {
    ctx.add(() => {
      gsap.set(children, { autoAlpha: 0 });
      if (options.trigger === 'load') play();
      else if (options.trigger !== 'manual') {
        ScrollTrigger.create({ trigger: container, start: options.start ?? 'top 88%', end: 'max', once: true, onEnter: play });
      }
    });
  }
  container.dataset.mkReady = '';

  return {
    play,
    destroy() {
      ctx.revert();
      delete container.dataset.mkReady;
    },
  };
}
