import { gsap, registerMotion } from '../../core/gsap';
import { motionSpring } from '../../core/physics-spring';
import { reduced } from '../../core/reduced';
import { wrap } from '../../core/math';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, type Instance } from '../../core/types';

export interface DockPillOptions { index?: number; onSelect?: (index: number, item: HTMLElement) => void; }
export interface DockPillInstance extends Instance { select(index: number): void; readonly index: number; }

export function createDockPill(root: HTMLElement | null, options: DockPillOptions = {}): DockPillInstance {
  const items = root ? [...root.querySelectorAll<HTMLElement>('[data-mk-dock-item]')] : [];
  if (!root || !items.length) return inert({ select() {}, index: 0 });
  registerMotion();
  const scope = createScope();
  const indicator = document.createElement('span');
  indicator.className = 'mk-dock-pill__indicator';
  indicator.setAttribute('aria-hidden', 'true');
  root.prepend(indicator);
  scope.add(() => indicator.remove());
  let index = Math.max(0, items.findIndex((item) => item.getAttribute('aria-current') === 'page'));
  let animation: gsap.core.Tween | undefined;
  const measure = (animate = true) => {
    if (scope.disposed) return;
    const item = items[index]!;
    const target = { x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight };
    animation?.kill();
    if (animate && !reduced()) animation = gsap.to(indicator, { ...target, ...motionSpring(...TIMING.springs.dockPill), overwrite: true });
    else gsap.set(indicator, target);
  };
  const select = (next: number, notify = true) => {
    if (scope.disposed || !Number.isFinite(next)) return;
    const candidate = wrap(Math.round(next), items.length);
    if (items[candidate]!.matches(':disabled, [aria-disabled="true"]')) return;
    index = candidate;
    items.forEach((item, position) => scope.attr(item, 'aria-current', position === index ? 'page' : null));
    measure(notify);
    if (notify) {
      options.onSelect?.(index, items[index]!);
      root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { index, item: items[index] } }));
    }
  };
  scope.on(root, 'click', (event) => {
    const item = (event.target as Element).closest<HTMLElement>('[data-mk-dock-item]');
    if (item && items.includes(item)) select(items.indexOf(item));
  });
  scope.on(root, 'keydown', (event) => {
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (current < 0) return;
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!direction && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    let next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : wrap(current + direction, items.length);
    for (let tries = 0; tries < items.length && items[next]!.matches(':disabled, [aria-disabled="true"]'); tries++) next = wrap(next + (direction || 1), items.length);
    select(next);
    items[index]!.focus();
  });
  if (typeof ResizeObserver === 'function') {
    const observer = scope.observe(new ResizeObserver(() => measure(false)));
    observer.observe(root);
    items.forEach((item) => observer.observe(item));
  }
  scope.on(window, 'resize', () => measure(false));
  scope.add(() => animation?.kill());
  select(options.index ?? index, false);
  return { select, get index() { return index; }, destroy: () => scope.dispose() };
}
