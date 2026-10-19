import { gsap, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { TIMING } from '../../core/timing';
import { slideIndicator } from '../../motion/indicator';

/*
 * Stepbro's PrettyTabs: an indicator slides onto the selected tab in 0.45 s on
 * the signature curve; a scrolling tab list centres the selection. Arrow keys
 * (by orientation), Home and End move the selection.
 */

export interface TabsOptions {
  orientation?: 'horizontal' | 'vertical';
  duration?: number;
  onSelect?: (index: number, tab: HTMLElement) => void;
}

export interface TabsInstance extends Instance {
  select(index: number): void;
  readonly index: number;
}

export function createTabs(root: HTMLElement | null, options: TabsOptions = {}): TabsInstance {
  const tabs = root ? [...root.querySelectorAll<HTMLElement>('[data-mk-tab]')] : [];
  if (!root || !tabs.length) {
    warnOnce('tabs: needs at least one [data-mk-tab]');
    return inert({ select() {}, index: 0 });
  }
  registerMotion();
  const { orientation = 'horizontal', duration = TIMING.indicator } = options;
  const indicator = root.querySelector<HTMLElement>('[data-mk-indicator]');
  const scope = createScope();
  const ctx = gsap.context(() => {});
  let index = Math.max(0, tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'));

  scope.attr(root, 'role', 'tablist');
  if (orientation === 'vertical') scope.attr(root, 'aria-orientation', 'vertical');

  const render = (immediate: boolean) => {
    tabs.forEach((tab, i) => {
      scope.attr(tab, 'role', 'tab');
      scope.attr(tab, 'aria-selected', String(i === index));
      scope.attr(tab, 'tabindex', i === index ? '0' : '-1');
    });
    if (indicator) ctx.add(() => slideIndicator(indicator, tabs[index], { immediate, duration, scroller: root, orientation }));
  };

  const select = (next: number, focus = false) => {
    const target = Math.min(tabs.length - 1, Math.max(0, next));
    if (focus) tabs[target].focus();
    if (target === index) return;
    index = target;
    render(false);
    root.dispatchEvent(new CustomEvent('mk:tab', { detail: { index, tab: tabs[index] }, bubbles: true }));
    options.onSelect?.(index, tabs[index]);
  };

  scope.on(root, 'click', (event) => {
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-tab]');
    const at = tab ? tabs.indexOf(tab) : -1;
    if (at >= 0) select(at);
  });
  scope.on(root, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const back = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    const forward = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    const moves: Record<string, number> = { [back]: index - 1, [forward]: index + 1, Home: 0, End: tabs.length - 1 };
    if (!(key in moves)) return;
    event.preventDefault();
    select(moves[key], true);
  });
  if (typeof ResizeObserver === 'function') {
    scope.observe(new ResizeObserver(() => render(true))).observe(root);
  }

  render(true);
  root.dataset.mkReady = '';

  return {
    select: (next: number) => select(next),
    get index() {
      return index;
    },
    destroy() {
      scope.dispose();
      ctx.revert();
      delete root.dataset.mkReady;
    },
  };
}
