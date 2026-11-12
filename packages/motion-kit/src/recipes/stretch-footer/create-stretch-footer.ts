import { registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { subscribe } from '../../core/loop';
import { damp, mapRange } from '../../core/math';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * stretch-footer: fixed behind the page and revealed by a 100dvh
 * "phantom" at the end of the flow. Smoothed scroll g = damp(g, scrollY, λ)
 * drives the title's scaleY (0 → 1) and lifts the footer from "title on the
 * bottom edge" to its resting place. The frame loop only runs while the
 * phantom is in view and g is still moving.
 */

export interface StretchFooterOptions {
  /** Spacer at the end of the flow; defaults to `[data-mk-phantom]` in the document. */
  phantom?: HTMLElement | null;
  /** Stretching title; defaults to `[data-mk-footer-title]` inside the footer. */
  title?: HTMLElement | null;
  /** Scroll smoothing (higher follows faster). */
  lambda?: number;
}

export type StretchFooterInstance = Instance;

export function createStretchFooter(footer: HTMLElement | null, options: StretchFooterOptions = {}): StretchFooterInstance {
  const phantom = options.phantom ?? document.querySelector<HTMLElement>('[data-mk-phantom]');
  const title = options.title ?? footer?.querySelector<HTMLElement>('[data-mk-footer-title]') ?? null;
  if (!footer || !phantom || !title) {
    warnOnce('stretch-footer: needs the footer, a [data-mk-phantom] spacer and a [data-mk-footer-title]');
    return inert();
  }
  registerMotion();
  const scope = createScope();
  footer.dataset.mkReady = '';
  scope.add(() => {
    delete footer.dataset.mkReady;
    footer.style.removeProperty('--mk-footer-scale');
    footer.style.removeProperty('--mk-footer-offset');
    if (!footer.getAttribute('style')) footer.removeAttribute('style');
  });
  if (reduced()) return { destroy: () => scope.dispose() };

  const lambda = options.lambda ?? 0.9;
  let phantomTop = 0;
  let titleBottom = 0;
  let viewport = innerHeight;
  let g = scrollY;

  const measure = () => {
    phantomTop = phantom.offsetTop;
    titleBottom = title.offsetTop + title.offsetHeight;
    viewport = innerHeight;
  };
  measure();

  let scale = '';
  let offset = '';
  const write = () => {
    const start = phantomTop - viewport;
    const nextScale = mapRange(g, start, phantomTop, 0, 1, true).toFixed(4);
    const nextOffset = mapRange(g, start, phantomTop, viewport - titleBottom, 0, true).toFixed(2);
    // Same values: no style write (and no style recalc).
    if (nextScale !== scale) footer.style.setProperty('--mk-footer-scale', (scale = nextScale));
    if (nextOffset !== offset) footer.style.setProperty('--mk-footer-offset', (offset = nextOffset));
  };

  // The loop runs only while the phantom is in view AND the smoothed scroll is
  // still catching up; at rest it stops (no frame callbacks) until the next scroll.
  let visible = false;
  let stop: (() => void) | null = null;
  const halt = () => {
    stop?.();
    stop = null;
  };
  // The scroll position is read in the scroll/observer callbacks, not in the
  // frame: reading scrollY there could force a layout after other writes.
  let target = scrollY;
  const update = (dt: number) => {
    g = damp(g, target, lambda, dt);
    if (Math.abs(g - target) < 0.05) {
      g = target;
      halt();
    }
    write();
  };
  const wake = () => {
    target = scrollY;
    if (visible && !stop && Math.abs(g - target) >= 0.05) stop = subscribe(update);
  };
  g = target; // settle on the current scroll position before the first frame
  write();
  scope.observe(
    new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (visible) wake();
      else halt();
    }),
  ).observe(phantom);
  scope.on(window, 'scroll', wake, { passive: true });
  scope.add(halt);
  const remeasure = () => {
    measure();
    write();
  };
  scope.observe(new ResizeObserver(remeasure)).observe(document.body);
  scope.on(window, 'resize', remeasure);

  return { destroy: () => scope.dispose() };
}
