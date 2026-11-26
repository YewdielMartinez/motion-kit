import { gsap, EASE, registerMotion } from '../core/gsap';
import { motionSpring } from '../core/physics-spring';
import { reduced } from '../core/reduced';
import { clearStyles, primeTransform } from '../core/styles';
import { TIMING } from '../core/timing';
import { backdropVeil, ghostOf } from './surface';

/*
 * project sheet: the surface rises from below the screen (0.72 s,
 * cubic(.16,1,.3,1)) while the page behind ([data-mk-underlay]) sinks to
 * scale .98 / opacity .4 on a 300/30 spring. It closes through an inert copy
 * that drops away, so focus returns at once.
 */

const UNDERLAY_STYLES = ['transform', 'translate', 'rotate', 'scale', 'transform-origin', 'opacity'];

export function sheetOpen(surface: HTMLElement) {
  if (reduced()) return null;
  registerMotion();
  primeTransform(surface);
  return gsap.fromTo(surface, { yPercent: 100 }, { yPercent: 0, duration: TIMING.sheet.open, ease: EASE.sheet, clearProps: 'transform' });
}

/** Side of a drawer surface: data-mk-drawer="left", else right. */
const slideFrom = (surface: HTMLElement) => (surface.dataset.mkDrawer === 'left' ? -1 : 1);

/** Drawer: the surface slides in from its side on the sheet curve. */
export function slideOpen(surface: HTMLElement) {
  if (reduced()) return null;
  registerMotion();
  primeTransform(surface);
  return gsap.fromTo(surface, { xPercent: 104 * slideFrom(surface) }, { xPercent: 0, duration: TIMING.sheet.open, ease: EASE.sheet, clearProps: 'transform' });
}

/** Slide a copy of the (still open) drawer back off its side, so focus returns at once. */
export function slideClose(surface: HTMLElement) {
  registerMotion();
  gsap.killTweensOf(surface);
  clearStyles([surface], ['transform', 'translate', 'rotate', 'scale']);
  const ghost = reduced() ? null : ghostOf(surface);
  if (!ghost) return null;
  const veil = backdropVeil(surface);
  document.body.append(veil, ghost);
  gsap.to(veil, { opacity: 0, duration: TIMING.sheet.close * 0.8, ease: 'power3.in', onComplete: () => veil.remove() });
  return gsap.to(ghost, { xPercent: 104 * slideFrom(surface), duration: TIMING.sheet.close * 0.8, ease: 'power3.in', onComplete: () => ghost.remove() });
}

/** Drop a copy of the (still open) sheet off the bottom of the screen. */
export function sheetClose(surface: HTMLElement, { inPlace = false }: { inPlace?: boolean } = {}) {
  registerMotion();
  const dragged = inPlace ? Number(gsap.getProperty(surface, 'y')) || 0 : 0;
  gsap.killTweensOf(surface);
  clearStyles([surface], ['transform', 'translate', 'rotate', 'scale']);
  const ghost = reduced() ? null : ghostOf(surface);
  if (!ghost) return null;
  const veil = backdropVeil(surface);
  document.body.append(veil, ghost);
  gsap.to(veil, { opacity: 0, duration: TIMING.sheet.close, ease: 'power3.in', onComplete: () => veil.remove() });
  return gsap.fromTo(
    ghost,
    { y: dragged, yPercent: 0 },
    { yPercent: 100, duration: TIMING.sheet.close, ease: EASE.sheet, onComplete: () => ghost.remove() },
  );
}

export function pushUnderlay(elements: HTMLElement[]) {
  if (!elements.length || reduced()) return;
  registerMotion();
  const { ease, duration } = motionSpring(...TIMING.springs.underlay);
  gsap.to(elements, {
    scale: TIMING.sheet.underlayScale,
    opacity: TIMING.sheet.underlayOpacity,
    transformOrigin: '50% 0',
    duration,
    ease,
    overwrite: 'auto',
  });
}

export function releaseUnderlay(elements: HTMLElement[], animated = true) {
  if (!elements.length) return;
  const restore = () => clearStyles(elements, UNDERLAY_STYLES);
  if (!animated || reduced()) {
    gsap.killTweensOf(elements);
    restore();
    return;
  }
  const { ease, duration } = motionSpring(...TIMING.springs.underlay);
  gsap.to(elements, { scale: 1, opacity: 1, duration, ease, overwrite: 'auto', onComplete: restore });
}
