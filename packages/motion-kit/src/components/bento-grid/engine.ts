import { Flip, gsap, EASE, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { reduced } from '../../core/reduced';
import { inert, type Instance } from '../../core/types';
import { blurIn, press } from '../../motion/micro';

export interface BentoGridOptions {
  columns?: number;
  gap?: number;
  /** Matches a whitespace-separated data-mk-category. Null shows every item. */
  filter?: string | null;
  duration?: number;
  onChange?: (keys: string[]) => void;
}
export interface BentoGridInstance extends Instance {
  refresh(): void;
  setFilter(filter: string | null): void;
  reorder(keys: string[]): void;
  /** Capture before an authored DOM mutation (add/remove/replace), then animate to its layout. */
  mutate(change: () => void): void;
  setOptions(options: Partial<BentoGridOptions>): void;
  readonly filter: string | null;
  readonly keys: string[];
}

/** Authored direct children are the grid items. Spans live in data-mk-col-span / data-mk-row-span. */
export function createBentoGrid(root: HTMLElement | null, options: BentoGridOptions = {}): BentoGridInstance {
  if (!root) return inert({ refresh() {}, setFilter() {}, reorder() {}, mutate() {}, setOptions() {}, filter: null, keys: [] });
  registerMotion();
  const scope = createScope();
  let opts = { ...options };
  let filter = opts.filter ?? null;
  let animation: gsap.core.Timeline | null = null;
  const micro = new Set<gsap.core.Animation>();
  const track = (value: gsap.core.Animation | null) => { if (value) micro.add(value); };
  const originals = [...root.childNodes];
  const originalItems = new Set(root.children);
  const remembered = new Set<HTMLElement>();
  let queued = 0;
  scope.attr(root, 'class', `${root.className} mk-bento-grid`.trim());
  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'data-mk-ready', '');
  const items = () => [...root.children].filter((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('data-mk-bento-item'));
  const key = (item: HTMLElement) => item.dataset.mkBentoItem!;
  const visible = () => items().filter((item) => !item.hidden);
  const save = (item: HTMLElement) => {
    if (remembered.has(item)) return;
    remembered.add(item);
    for (const attr of ['style', 'hidden', 'inert', 'aria-hidden', 'data-flip-id']) scope.attr(item, attr, item.getAttribute(attr));
  };
  items().forEach(save);
  let last: ReturnType<typeof Flip.getState> | undefined;
  const notify = () => {
    const keys = visible().map(key);
    opts.onChange?.(keys);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { keys, filter } }));
  };
  const paint = () => {
    const desired = Number.isFinite(opts.columns) ? Math.max(1, Math.min(12, Math.round(opts.columns!))) : 3;
    const cols = root.clientWidth > 0 && root.clientWidth < 280 ? 1 : root.clientWidth > 0 && root.clientWidth < 440 ? Math.min(2, desired) : desired;
    root.style.setProperty('--mk-bento-columns', String(cols));
    root.style.setProperty('--mk-bento-gap', `${Math.max(0, opts.gap ?? 12)}px`);
    items().forEach((item) => {
      save(item);
      item.style.setProperty('--mk-bento-col-span', String(Math.max(1, Math.min(cols, Number(item.dataset.mkColSpan) || 1))));
      item.style.setProperty('--mk-bento-row-span', String(Math.max(1, Math.min(8, Number(item.dataset.mkRowSpan) || 1))));
      const show = !filter || (item.dataset.mkCategory ?? '').split(/\s+/).includes(filter);
      if (!show && item.contains(document.activeElement)) { scope.attr(root, 'tabindex', root.getAttribute('tabindex')); root.tabIndex = -1; root.focus(); }
      item.hidden = !show;
      item.inert = !show;
      item.setAttribute('aria-hidden', String(!show));
    });
    scope.attr(root, 'data-mk-empty', visible().length ? null : '');
    if (!root.hasAttribute('data-mk-empty-label')) scope.attr(root, 'data-mk-empty-label', 'No hay elementos en esta vista.');
  };
  const transition = (state = last, entering: HTMLElement[] = []) => {
    if (scope.disposed) return;
    animation?.kill();
    paint();
    if (!reduced()) {
      animation = Flip.from(state ?? Flip.getState([]), { targets: visible(), duration: Math.max(0, opts.duration ?? .55), ease: EASE.signature, stagger: .025, absolute: false, scale: false, prune: true, onComplete: () => { if (!scope.disposed) last = Flip.getState(visible()); } });
      track(blurIn(entering.filter((item) => !item.hidden), { from: 'soft', stagger: .04, duration: .35 }));
    }
    if (!reduced()) last = Flip.getState(visible());
  };
  const capture = () => {
    animation?.kill();
    if (reduced()) return undefined;
    const focused = document.activeElement as HTMLElement | null;
    Flip.killFlipsOf(items());
    const state = Flip.getState(visible());
    if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true });
    return state;
  };
  const mutate = (change: () => void) => {
    if (scope.disposed) return;
    const focused = document.activeElement as HTMLElement | null;
    const state = capture();
    const before = new Set(items());
    change();
    transition(state, items().filter((item) => !before.has(item)));
    if (focused && focused !== document.body && root.contains(focused) && !focused.closest('[hidden], [inert]')) focused.focus({ preventScroll: true });
    else if (focused && !focused.isConnected) { scope.attr(root, 'tabindex', root.getAttribute('tabindex')); root.tabIndex = -1; root.focus(); }
    observer?.takeRecords();
    notify();
  };
  const setFilter = (next: string | null) => {
    if (scope.disposed || next === filter) return;
    const state = capture();
    const before = new Set(visible());
    filter = next;
    paint();
    transition(state, visible().filter((item) => !before.has(item)));
    notify();
  };
  const refresh = () => {
    if (scope.disposed) return;
    transition(last, items().filter((item) => !remembered.has(item)));
  };
  const observer = typeof MutationObserver === 'function' ? scope.observe(new MutationObserver((records) => {
    // Observe authored data only: engine style/hidden writes and nested content
    // changes must not schedule another layout or create an observer loop.
    if (!records.some((record) => record.type === 'childList' ? record.target === root : record.target instanceof HTMLElement && record.target.parentElement === root)) return;
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(refresh);
  })) : null;
  observer?.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mk-category', 'data-mk-col-span', 'data-mk-row-span'] });
  scope.on(root, 'click', (event) => {
    const control = (event.target as Element).closest<HTMLElement>('button, a');
    if (control && root.contains(control) && !control.matches(':disabled, [aria-disabled="true"]')) { scope.attr(control, 'style', control.getAttribute('style')); track(press(control)); }
  });
  if (typeof ResizeObserver === 'function') {
    let width = root.clientWidth;
    const resize = scope.observe(new ResizeObserver(() => { if (root.clientWidth !== width) { width = root.clientWidth; animation?.kill(); paint(); last = Flip.getState(visible()); } }));
    resize.observe(root);
  }
  paint(); if (!reduced()) last = Flip.getState(visible());
  track(blurIn(visible(), { from: 'soft', stagger: .04 }));
  return {
    refresh, mutate, setFilter,
    reorder(keys) { mutate(() => { const byKey = new Map(items().map((item) => [key(item), item])); for (const id of new Set(keys)) { const item = byKey.get(id); if (item) { root.append(item); byKey.delete(id); } } byKey.forEach((item) => root.append(item)); }); },
    setOptions(next) { if (scope.disposed) return; const state = capture(); opts = { ...opts, ...next }; if (next.filter !== undefined) filter = next.filter; transition(state); },
    get filter() { return filter; }, get keys() { return visible().map(key); },
    destroy() {
      if (scope.disposed) return;
      cancelAnimationFrame(queued); animation?.kill(); micro.forEach((value) => value.kill()); if (!reduced()) Flip.killFlipsOf(items()); gsap.killTweensOf([...remembered]);
      scope.dispose();
      // Preserve externally added content while restoring the initial authored order.
      const added = [...root.childNodes].filter((node) => !originals.includes(node) && !(node instanceof Element && originalItems.has(node)));
      root.replaceChildren(...originals, ...added);
    },
  };
}
