import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';

/*
 * Stepbro's PrettyTabs: the indicator fits the selected option's box in 0.45 s
 * on the signature curve (Flip.fit in the original; here the same box is
 * tweened directly). The indicator is an absolutely positioned child at 0,0 of
 * the group. A scrolling group centres the selected option.
 */

export interface IndicatorOptions {
  immediate?: boolean;
  duration?: number;
  /** Scroll container to centre the target in (when it overflows). */
  scroller?: HTMLElement | null;
  orientation?: 'horizontal' | 'vertical';
}

export function slideIndicator(indicator: HTMLElement, target: HTMLElement | null, options: IndicatorOptions = {}) {
  registerMotion();
  const { immediate = false, duration = TIMING.indicator, scroller, orientation = 'horizontal' } = options;
  gsap.killTweensOf(indicator);
  if (!target) {
    gsap.set(indicator, { opacity: 0 });
    return null;
  }
  const box = { x: target.offsetLeft, y: target.offsetTop, width: target.offsetWidth, height: target.offsetHeight, opacity: 1 };
  if (scroller) {
    const horizontal = orientation === 'horizontal';
    const overflow = horizontal ? scroller.scrollWidth > scroller.clientWidth : scroller.scrollHeight > scroller.clientHeight;
    if (overflow && typeof scroller.scrollTo === 'function') {
      const offset = horizontal
        ? box.x - (scroller.clientWidth - box.width) / 2
        : box.y - (scroller.clientHeight - box.height) / 2;
      scroller.scrollTo({ [horizontal ? 'left' : 'top']: offset, behavior: immediate || reduced() ? 'auto' : 'smooth' });
    }
  }
  if (immediate || reduced()) {
    gsap.set(indicator, box);
    return null;
  }
  return gsap.to(indicator, { ...box, duration, ease: EASE.signature });
}
