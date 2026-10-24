import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

/*
 * Scroll dock (DOVV Studio quick navigation): a floating capsule that rises
 * once the page is scrolled past `threshold` viewports and sinks again when
 * `hideWhen` (the footer) comes within `hideOffset` px of the bottom edge.
 * The rise is CSS: translateY 140 % → 0 in .6 s cubic-bezier(.32,1.25,.5,1),
 * opacity .3 s. Keyboard focus inside shows it whatever the scroll.
 */

export interface ScrollDockOptions {
  /** Scroll distance before it shows, in viewport heights. */
  threshold?: number;
  /** Element (or selector) that sends it away when it reaches the viewport bottom. */
  hideWhen?: Element | string | null;
  /** px above the bottom edge at which `hideWhen` counts as reached. */
  hideOffset?: number;
  /** Scrolling element (or selector, looked up from the dock outwards); the window by default. */
  scroller?: HTMLElement | string | null;
  onChange?: (visible: boolean) => void;
}

export interface ScrollDockInstance extends Instance {
  readonly visible: boolean;
  /** Re-read the scroll position (after layout changes). */
  update(): void;
}

export function createScrollDock(root: HTMLElement | null, options: ScrollDockOptions = {}): ScrollDockInstance {
  if (!root) return inert({ visible: false, update() {} });
  const scope = createScope();
  const threshold = Number.isFinite(options.threshold) ? Math.max(0, options.threshold!) : 0.6;
  const hideOffset = Number.isFinite(options.hideOffset) ? options.hideOffset! : 40;
  const scroller = typeof options.scroller === 'string'
    ? root.closest<HTMLElement>(options.scroller) ?? document.querySelector<HTMLElement>(options.scroller)
    : options.scroller ?? null;
  const hideTarget = () => (typeof options.hideWhen === 'string' ? document.querySelector(options.hideWhen) : options.hideWhen ?? null);
  let visible = false;
  let queued = false;
  scope.attr(root, 'data-mk-ready', '');

  const update = () => {
    queued = false;
    if (scope.disposed) return;
    const offset = scroller ? scroller.scrollTop : window.scrollY;
    const viewport = scroller ? scroller.clientHeight : window.innerHeight;
    const bottom = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight;
    const end = hideTarget();
    const reachedEnd = end ? end.getBoundingClientRect().top < bottom - hideOffset : false;
    const next = offset > viewport * threshold && !reachedEnd;
    if (next === visible) return;
    visible = next;
    scope.attr(root, 'data-mk-visible', next ? '' : null);
    options.onChange?.(next);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { visible: next } }));
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  scope.on(scroller ?? window, 'scroll', queue, { passive: true });
  scope.on(window, 'resize', queue, { passive: true });
  update();

  return {
    get visible() { return visible; },
    update,
    destroy: () => scope.dispose(),
  };
}
