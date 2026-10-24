import { gsap, reduced } from '@yewdiel21/motion-kit';

/** Flotación ±amplitude px con periodo `period` s, sine.inOut yoyo. */
export function createFloat(el: HTMLElement, { amplitude = 10, period = 3 } = {}) {
  if (reduced()) return { destroy() {} };
  const tween = gsap.fromTo(el, { y: amplitude }, { y: -amplitude, duration: period / 2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  return {
    destroy() {
      tween.kill();
      gsap.set(el, { clearProps: 'y' });
    },
  };
}
