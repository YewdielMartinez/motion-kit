import { registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { whileVisible } from '../../core/loop';
import { damp, mapRange } from '../../core/math';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * spencergabor.com footer: fixed behind the page and revealed by a 100dvh
 * "phantom" at the end of the flow. Smoothed scroll g = damp(g, scrollY, λ)
 * drives the title's scaleY (0 → 1) and lifts the footer from "title on the
 * bottom edge" to its resting place.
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
  scope.observe(new ResizeObserver(measure)).observe(document.body);
  scope.on(window, 'resize', measure);

  const update = (dt: number) => {
    g = damp(g, scrollY, lambda, dt);
    const start = phantomTop - viewport;
    footer.style.setProperty('--mk-footer-scale', mapRange(g, start, phantomTop, 0, 1, true).toFixed(4));
    footer.style.setProperty('--mk-footer-offset', mapRange(g, start, phantomTop, viewport - titleBottom, 0, true).toFixed(2));
  };
  update(100); // settle on the current scroll position before the first frame
  scope.add(whileVisible(phantom, update, '0px'));

  return { destroy: () => scope.dispose() };
}
