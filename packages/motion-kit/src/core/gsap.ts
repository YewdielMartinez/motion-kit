import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { Flip } from 'gsap/Flip';
import { PATHS, springPath } from './curves';

/** Spencer's elastic overshoot; close to the `--mk-ease-elastic` CSS curve. */
export const ELASTIC = 'elastic.out(1, 0.45)';

/** Custom eases registered by `registerMotion()` (Stepbro curves). Use the names as GSAP `ease` values. */
export const EASE = {
  signature: 'mk-signature',
  flow: 'mk-flow',
  /** A closing surface's fade (`.56,.27,0,1`). Kept from v0.1; same curve as `fadeAway`. */
  close: 'mk-close',
  fadeAway: 'mk-fade-away',
  /** A closing surface's blur (`.37,.35,0,1`). */
  blurAway: 'mk-blur-away',
  chatScroll: 'mk-chat-scroll',
  /** Items travelling to a new place in a list (spring ratio .52). */
  layoutReflow: 'mk-layout-reflow',
  /** A dragged item landing in its slot (spring ratio .62). */
  sortableLand: 'mk-sortable-land',
  slot: 'mk-slot',
  slotResize: 'mk-slot-resize',
  liquidSize: 'mk-liquid-size',
  swatch: 'mk-swatch',
  swatchLight: 'mk-swatch-light',
  sheet: 'mk-sheet',
  inOut: 'mk-in-out',
} as const;

const CURVES: Record<keyof typeof EASE, string> = {
  signature: PATHS.signature,
  flow: PATHS.flow,
  close: '.56,.27,0,1',
  fadeAway: '.56,.27,0,1',
  blurAway: '.37,.35,0,1',
  chatScroll: PATHS.chatScroll,
  layoutReflow: springPath(0.52),
  sortableLand: springPath(0.62),
  slot: '.34,1.56,.64,1',
  slotResize: '.2,0,0,1',
  liquidSize: '.8,.3,.5,.8',
  swatch: '.38,.49,0,1.5',
  swatchLight: '.11,1,0,1',
  sheet: '.16,1,.3,1',
  inOut: '.42,0,.58,1',
};

let registered = false;

/** Register plugins and eases once. Safe to call from every recipe and during SSR (no-op). */
export function registerMotion() {
  if (typeof window === 'undefined') return;
  // Cancels the MK_HEAD_SCRIPT safety net: JS owns the entrance states from here on.
  document.documentElement.classList.add('mk-ready');
  if (registered) return;
  registered = true;
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, Flip);
  for (const key of Object.keys(EASE) as Array<keyof typeof EASE>) CustomEase.create(EASE[key], CURVES[key]);
}

export { gsap, ScrollTrigger, SplitText, CustomEase, Flip };
