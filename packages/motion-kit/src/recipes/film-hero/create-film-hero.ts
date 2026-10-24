import { gsap, registerMotion } from '../../core/gsap';
import { entrances, reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface FilmHeroOptions {
  duration?: number;
  stagger?: number;
  /** Media travel as a fraction of the hero height. 0 disables parallax. */
  parallax?: number;
  scale?: number;
  edge?: 'organic' | 'straight';
  /** Scrollable demo panels and nested page shells can supply their own scroll root. */
  scroller?: HTMLElement | Window;
}
export interface FilmHeroInstance extends Instance { replay(): void; refresh(): void; }

/** Editorial line reveals with scoped, scroll-driven media. Organic edge is an approximation. */
export function createFilmHero(root: HTMLElement | null, options: FilmHeroOptions = {}): FilmHeroInstance {
  if (!root) return inert({ replay() {}, refresh() {} });
  const scope = createScope();
  scope.attr(root, 'data-mk-film-ready', '');
  scope.attr(root, 'data-mk-film-edge', options.edge ?? 'organic');
  scope.attr(root, 'style', root.getAttribute('style'));
  const still = reduced();
  const lines = [...root.querySelectorAll<HTMLElement>('[data-mk-film-line]')];
  const rules = [...root.querySelectorAll<HTMLElement>('[data-mk-film-rule]')];
  [...lines, ...rules].forEach(element => scope.attr(element, 'style', element.getAttribute('style')));
  let timeline: gsap.core.Timeline | null = null;
  const context = gsap.context(() => {}, root);
  const replay = () => {
    if (scope.disposed || !entrances()) return;
    registerMotion();
    context.add(() => {
      timeline?.kill();
      timeline = gsap.timeline();
      if (lines.length) timeline.fromTo(lines, { yPercent: 120 }, { yPercent: 0, duration: options.duration ?? .7, stagger: options.stagger ?? .08, ease: 'power3.out' }, 0);
      if (rules.length) timeline.fromTo(rules, { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: .9, stagger: .06, ease: 'power3.out' }, .08);
    });
  };
  replay();
  const scroller = options.scroller ?? root.closest<HTMLElement>('[data-mk-scroll-root]') ?? window;
  let frame = 0;
  const refresh = () => {
    if (scope.disposed || still) return;
    const rect = root.getBoundingClientRect();
    const view = scroller instanceof HTMLElement ? scroller.getBoundingClientRect() : { top: 0, height: window.innerHeight };
    const progress = Math.max(0, Math.min(1, (view.top - rect.top) / Math.max(1, rect.height)));
    root.style.setProperty('--mk-film-shift', `${(progress * rect.height * (options.parallax ?? .12)).toFixed(2)}px`);
    root.style.setProperty('--mk-film-scale', String((options.scale ?? 1.08) - progress * Math.max(0, (options.scale ?? 1.08) - 1)));
  };
  if (!still) {
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; refresh(); });
    };
    scope.on(scroller, 'scroll', schedule, { passive: true });
    scope.on(window, 'resize', schedule, { passive: true });
    if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(schedule)).observe(root);
    scope.add(() => cancelAnimationFrame(frame));
    refresh();
  }
  scope.add(() => { timeline?.kill(); context.revert(); });
  return { replay, refresh, destroy: () => scope.dispose() };
}
