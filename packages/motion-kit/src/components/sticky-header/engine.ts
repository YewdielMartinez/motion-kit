import { gsap, EASE, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { reduced } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

export interface StickyHeaderOptions {
  /** Own scrolling container; window by default. */
  scroller?: HTMLElement | string | null;
  expandedHeight?: number;
  compactHeight?: number;
  /** Start compacting after this scroll position, in pixels. */
  threshold?: number;
  /** Pixels of scroll over which geometry changes. */
  range?: number;
  top?: number;
  disabled?: boolean;
  onChange?: (compact: boolean) => void;
}
export interface StickyHeaderInstance extends Instance {
  update(): void;
  setOptions(options: Partial<StickyHeaderOptions>): void;
  readonly compact: boolean;
  readonly progress: number;
}

/** The authored surface changes geometry inside a stable, expanded-height sticky slot. */
export function createStickyHeader(root: HTMLElement | null, options: StickyHeaderOptions = {}): StickyHeaderInstance {
  const surface = root?.querySelector<HTMLElement>('[data-mk-sticky-surface]');
  if (!root || !surface) { if (root) warnOnce('sticky-header: needs an authored [data-mk-sticky-surface]'); return inert({ update() {}, setOptions() {}, compact: false, progress: 0 }); }
  registerMotion();
  const scope = createScope();
  let opts = { ...options };
  let scroller: HTMLElement | null = null;
  let unbind = () => {};
  let frame = 0;
  let progress = -1;
  let compact = false;
  const title = surface.querySelector<HTMLElement>('[data-mk-sticky-title]');
  const subtitle = surface.querySelector<HTMLElement>('[data-mk-sticky-subtitle]');
  const animations = new Set<gsap.core.Animation>();
  const track = (animation: gsap.core.Animation | null) => { if (animation) animations.add(animation); };
  for (const node of [root, surface, title, subtitle]) if (node) scope.attr(node, 'style', node.getAttribute('style'));
  scope.attr(root, 'class', `${root.className} mk-sticky-header`.trim());
  scope.attr(root, 'data-mk-ready', '');
  const dimensions = () => {
    const large = Number.isFinite(opts.expandedHeight) ? Math.max(48, opts.expandedHeight!) : 104;
    const small = Number.isFinite(opts.compactHeight) ? Math.max(40, Math.min(large, opts.compactHeight!)) : Math.min(64, large);
    root.style.setProperty('--mk-sticky-expanded-height', `${large}px`);
    root.style.setProperty('--mk-sticky-top', `${Math.max(0, opts.top ?? 0)}px`);
    return { large, small };
  };
  const update = () => {
    frame = 0;
    if (scope.disposed) return;
    const { large, small } = dimensions();
    const position = scroller ? scroller.scrollTop : window.scrollY;
    const next = opts.disabled ? 0 : Math.max(0, Math.min(1, (position - Math.max(0, opts.threshold ?? 8)) / Math.max(1, opts.range ?? 96)));
    if (next === progress) return;
    const initial = progress < 0;
    progress = next;
    const isCompact = next >= .5;
    scope.attr(root, 'data-mk-compact', String(isCompact));
    scope.attr(root, 'data-mk-disabled', opts.disabled ? '' : null);
    const duration = reduced() || initial ? 0 : .22;
    track(gsap.to(surface, { height: large + (small - large) * next, borderRadius: 24 - 8 * next, paddingLeft: 24 - 8 * next, paddingRight: 24 - 8 * next, duration, ease: EASE.swatch, overwrite: 'auto' }));
    if (title) track(gsap.to(title, { scale: 1 - .16 * next, y: -2 * next, transformOrigin: 'left center', duration, ease: EASE.swatch, overwrite: 'auto' }));
    if (subtitle) track(gsap.to(subtitle, { opacity: 1 - next, y: -8 * next, height: `${(1 - next) * 1.5}em`, filter: `blur(${next * 4}px)`, duration, ease: EASE.signature, overwrite: 'auto' }));
    if (isCompact !== compact) {
      compact = isCompact;
      opts.onChange?.(compact);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { compact, progress } }));
    }
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
  const bind = () => {
    unbind();
    scroller = typeof opts.scroller === 'string' ? (() => { try { return root.closest<HTMLElement>(opts.scroller) ?? document.querySelector<HTMLElement>(opts.scroller); } catch { return null; } })() : opts.scroller ?? null;
    const target = scroller ?? window;
    target.addEventListener('scroll', queue, { passive: true });
    unbind = () => target.removeEventListener('scroll', queue);
  };
  scope.on(window, 'resize', queue, { passive: true });
  scope.on(surface, 'click', (event) => {
    const control = (event.target as Element).closest<HTMLElement>('button, a');
    if (control && !control.matches(':disabled, [aria-disabled="true"]')) { scope.attr(control, 'style', control.getAttribute('style')); track(press(control)); }
  });
  if (typeof ResizeObserver === 'function') { const observer = scope.observe(new ResizeObserver(queue)); observer.observe(root); }
  bind(); update();
  return {
    update, get compact() { return compact; }, get progress() { return Math.max(0, progress); },
    setOptions(next) { if (scope.disposed) return; opts = { ...opts, ...next }; if ('scroller' in next) bind(); progress = -1; update(); },
    destroy() { if (scope.disposed) return; cancelAnimationFrame(frame); unbind(); animations.forEach((animation) => animation.kill()); gsap.killTweensOf([surface, title, subtitle].filter((node): node is HTMLElement => !!node)); scope.dispose(); },
  };
}
