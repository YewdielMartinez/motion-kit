import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

/** Spencer's elastic overshoot; close to the `--mk-ease-elastic` CSS curve. */
export const ELASTIC = 'elastic.out(1, 0.45)';

/** Custom eases registered by `registerMotion()` (Stepbro curves). */
export const EASE = {
  signature: 'mk-signature',
  flow: 'mk-flow',
  close: 'mk-close',
} as const;

let registered = false;

/** Register plugins and eases once. Safe to call from every recipe and during SSR (no-op). */
export function registerMotion() {
  if (registered || typeof window === 'undefined') return;
  registered = true;
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create(EASE.signature, 'M0,0 C0.308,0.19 0.107,0.633 0.288,0.866 0.382,0.987 0.656,1 1,1');
  CustomEase.create(EASE.flow, 'M0,0 C0.25,0.1 0.25,1 1,1');
  CustomEase.create(EASE.close, '.56,.27,0,1');
  // Cancels the MK_HEAD_SCRIPT safety net: JS owns the entrance states from here on.
  document.documentElement.classList.add('mk-ready');
}

export { gsap, ScrollTrigger, SplitText };
