import { gsap, registerMotion } from '../../core/gsap';
import { inert, warnOnce, type Instance } from '../../core/types';
import { TIMING } from '../../core/timing';
import { captureLayout, reflowLayout, type CapturedLayout } from '../../motion/layout';

/*
 * Stepbro's layout reflow on a list: call `capture()` before changing the DOM
 * and `play()` after it; moved items travel on a spring and new ones grow in.
 * Give items a stable `data-flip-id` so moves pair up.
 */

export interface ReflowOptions {
  selector?: string;
  duration?: number;
}

export interface ReflowInstance extends Instance {
  capture(): void;
  play(): void;
}

export function createReflow(root: HTMLElement | null, options: ReflowOptions = {}): ReflowInstance {
  if (!root) {
    warnOnce('reflow: missing root');
    return inert({ capture() {}, play() {} });
  }
  registerMotion();
  const { selector = '[data-mk-item]', duration = TIMING.layoutTravel } = options;
  const ctx = gsap.context(() => {});
  let captured: CapturedLayout | null = null;
  root.dataset.mkReady = '';

  return {
    capture() {
      captured = captureLayout(root, selector);
    },
    play() {
      if (!captured) return;
      const state = captured;
      captured = null;
      ctx.add(() => reflowLayout(root, selector, state, { duration }));
    },
    destroy() {
      ctx.revert();
      captured = null;
      delete root.dataset.mkReady;
    },
  };
}
