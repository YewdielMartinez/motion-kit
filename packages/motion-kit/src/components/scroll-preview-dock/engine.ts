import { gsap, EASE, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { reduced } from '../../core/reduced';
import { inert, type Instance } from '../../core/types';
import { blurIn, press } from '../../motion/micro';

export interface ScrollPreviewDockItem {
  id: string;
  label: string;
  description?: string;
  thumbnail?: string;
  /** A section element or selector. Defaults to the element with this item's id. */
  section?: HTMLElement | string;
  disabled?: boolean;
}
export interface ScrollPreviewDockOptions {
  items?: ScrollPreviewDockItem[];
  scroller?: HTMLElement | string | null;
  offset?: number;
  label?: string;
  disabled?: boolean;
  onChange?: (id: string) => void;
}
export interface ScrollPreviewDockInstance extends Instance {
  select(id: string): void;
  update(): void;
  setOptions(options: Partial<ScrollPreviewDockOptions>): void;
  readonly value: string;
}

/** Native section links, a travelling selection pill, and a focus/hover preview. */
export function createScrollPreviewDock(root: HTMLElement | null, options: ScrollPreviewDockOptions = {}): ScrollPreviewDockInstance {
  if (!root) return inert({ select() {}, update() {}, setOptions() {}, value: '' });
  registerMotion();
  const scope = createScope();
  let opts = { ...options };
  let current = '';
  let previewed = '';
  let frame = 0;
  let scrolling: gsap.core.Tween | null = null;
  let unbindScroller = () => {};
  let scroller: HTMLElement | null = null;
  const original = [...root.childNodes];
  const animations = new Set<gsap.core.Animation>();
  const track = (animation: gsap.core.Animation | null) => { if (animation) animations.add(animation); };
  const panel = document.createElement('div');
  panel.className = 'mk-scroll-preview-dock__preview';
  panel.setAttribute('aria-hidden', 'true');
  const image = document.createElement('span');
  image.className = 'mk-scroll-preview-dock__image';
  const copy = document.createElement('span');
  const title = document.createElement('strong');
  const description = document.createElement('span');
  description.className = 'mk-scroll-preview-dock__description';
  copy.append(title, description);
  panel.append(image, copy);
  const nav = document.createElement('nav');
  nav.className = 'mk-scroll-preview-dock__nav';
  const pill = document.createElement('span');
  pill.className = 'mk-scroll-preview-dock__pill';
  pill.setAttribute('aria-hidden', 'true');
  const empty = document.createElement('p');
  empty.className = 'mk-scroll-preview-dock__empty';
  empty.textContent = 'No hay secciones para explorar.';
  root.replaceChildren(panel, nav, empty);
  scope.attr(root, 'class', `${root.className} mk-scroll-preview-dock`.trim());
  scope.attr(root, 'data-mk-ready', '');
  const items = () => opts.items ?? [];
  const enabled = (item: ScrollPreviewDockItem) => !opts.disabled && !item.disabled;
  const section = (item: ScrollPreviewDockItem) => {
    if (item.section instanceof HTMLElement) return item.section;
    if (!item.section) return document.getElementById(item.id);
    try { return (scroller ?? document).querySelector<HTMLElement>(item.section); } catch { return null; }
  };
  const links = () => [...nav.querySelectorAll<HTMLAnchorElement>('a')];
  const thumb = (node: HTMLElement, item: ScrollPreviewDockItem) => {
    node.replaceChildren();
    if (item.thumbnail) { const img = document.createElement('img'); img.src = item.thumbnail; img.alt = ''; img.draggable = false; node.append(img); }
    else { const letter = document.createElement('span'); letter.textContent = item.label.slice(0, 2); node.append(letter); }
  };
  const preview = (id: string, animate = true) => {
    const item = items().find((item) => item.id === id);
    if (!item || previewed === id) return;
    previewed = id;
    thumb(image, item);
    title.textContent = item.label;
    description.textContent = item.description ?? 'Explorar sección';
    for (const link of links()) link.dataset.mkPreview = String(link.dataset.mkSection === id);
    if (animate) { gsap.killTweensOf(panel); track(blurIn(panel, { from: 'soft', duration: .28 })); }
  };
  const place = (animate = true) => {
    const active = links().find((link) => link.dataset.mkSection === current);
    pill.hidden = !active;
    if (!active) return;
    track(gsap.to(pill, { x: active.offsetLeft, y: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight, duration: reduced() || !animate ? 0 : .45, ease: EASE.swatch, overwrite: 'auto' }));
  };
  const activate = (id: string, notify = true) => {
    if (scope.disposed || current === id) return;
    current = id;
    for (const link of links()) {
      if (link.dataset.mkSection === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    place();
    if (!root.contains(document.activeElement) && !root.matches(':hover')) preview(id);
    else if (!previewed) preview(id, false);
    if (notify) {
      opts.onChange?.(id);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value: id } }));
    }
  };
  const update = () => {
    frame = 0;
    if (scope.disposed) return;
    const top = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
    const height = scroller ? scroller.clientHeight : window.innerHeight;
    const line = top + Math.min(120, height * .3) + (opts.offset ?? 0);
    const targets = items().filter(enabled).map((item) => ({ item, node: section(item) })).filter((entry): entry is { item: ScrollPreviewDockItem; node: HTMLElement } => !!entry.node);
    let target: (typeof targets)[number] | undefined = targets[0];
    for (const entry of targets) if (entry.node.getBoundingClientRect().top <= line) target = entry;
    const atEnd = scroller ? scroller.scrollHeight > scroller.clientHeight && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2 : document.documentElement.scrollHeight > window.innerHeight && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (atEnd) target = targets.at(-1);
    if (target) activate(target.item.id);
    place(false);
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
  const bindScroller = () => {
    unbindScroller();
    scroller = typeof opts.scroller === 'string' ? (() => { try { return root.closest<HTMLElement>(opts.scroller) ?? document.querySelector<HTMLElement>(opts.scroller); } catch { return null; } })() : opts.scroller ?? null;
    const target = scroller ?? window;
    target.addEventListener('scroll', queue, { passive: true });
    target.addEventListener('wheel', cancelScroll, { passive: true });
    target.addEventListener('touchstart', cancelScroll, { passive: true });
    unbindScroller = () => { target.removeEventListener('scroll', queue); target.removeEventListener('wheel', cancelScroll); target.removeEventListener('touchstart', cancelScroll); };
  };
  function cancelScroll() { scrolling?.kill(); scrolling = null; }
  const select = (id: string) => {
    if (scope.disposed) return;
    const item = items().find((entry) => entry.id === id);
    if (!item || !enabled(item)) return;
    const target = section(item);
    if (!target) return;
    cancelScroll();
    const top = Math.max(0, (scroller ? scroller.scrollTop + target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientTop : window.scrollY + target.getBoundingClientRect().top) - (opts.offset ?? 0));
    activate(id);
    preview(id);
    if (scroller) {
      if (reduced()) scroller.scrollTop = top;
      else scrolling = gsap.to(scroller, { scrollTop: top, duration: .65, ease: EASE.signature, overwrite: 'auto', onUpdate: queue });
    } else if (reduced()) window.scrollTo({ top, behavior: 'instant' });
    else {
      const position = { top: window.scrollY };
      scrolling = gsap.to(position, { top, duration: .65, ease: EASE.signature, onUpdate: () => { window.scrollTo(0, position.top); queue(); } });
    }
  };
  const render = () => {
    gsap.killTweensOf(pill);
    nav.replaceChildren(pill);
    nav.setAttribute('aria-label', opts.label ?? 'Explorar secciones');
    const unique = new Set<string>();
    for (const item of items()) {
      if (!item.id || unique.has(item.id)) continue;
      unique.add(item.id);
      const link = document.createElement('a');
      link.href = `#${encodeURIComponent(section(item)?.id || item.id)}`;
      link.dataset.mkSection = item.id;
      link.className = 'mk-scroll-preview-dock__item';
      const cover = document.createElement('span');
      cover.className = 'mk-scroll-preview-dock__thumb';
      cover.setAttribute('aria-hidden', 'true');
      thumb(cover, item);
      const label = document.createElement('span');
      label.textContent = item.label;
      link.append(cover, label);
      if (!enabled(item)) { link.setAttribute('aria-disabled', 'true'); link.tabIndex = -1; }
      nav.append(link);
    }
    empty.hidden = unique.size > 0;
    panel.hidden = unique.size === 0;
    nav.hidden = unique.size === 0;
    scope.attr(root, 'data-mk-disabled', opts.disabled ? '' : null);
    previewed = '';
    const next = items().find((item) => item.id === current && enabled(item)) ?? items().find(enabled);
    current = '';
    if (next) { activate(next.id, false); preview(next.id, false); }
    else pill.hidden = true;
  };
  scope.on(nav, 'click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-mk-section]');
    if (!link) return;
    if (link.getAttribute('aria-disabled') === 'true') { event.preventDefault(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    const item = items().find((item) => item.id === link.dataset.mkSection);
    if (!item || !section(item)) return;
    event.preventDefault(); track(press(link)); select(item.id);
  });
  scope.on(nav, 'pointerover', (event) => { const link = (event.target as Element).closest<HTMLElement>('a[data-mk-section]'); if (link && link.getAttribute('aria-disabled') !== 'true') preview(link.dataset.mkSection!); });
  scope.on(nav, 'focusin', (event) => { const link = (event.target as Element).closest<HTMLElement>('a[data-mk-section]'); if (link) preview(link.dataset.mkSection!); });
  scope.on(root, 'pointerleave', () => { if (!root.contains(document.activeElement)) preview(current); });
  scope.on(root, 'focusout', (event) => { if (!root.contains(event.relatedTarget as Node | null)) preview(current); });
  scope.on(nav, 'keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { if (['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) cancelScroll(); return; }
    const available = links().filter((link) => link.getAttribute('aria-disabled') !== 'true');
    const index = available.indexOf(document.activeElement as HTMLAnchorElement);
    if (index < 0 || !available.length) return;
    event.preventDefault();
    available[event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + available.length) % available.length]?.focus();
  });
  scope.on(window, 'resize', queue, { passive: true });
  if (typeof ResizeObserver === 'function') { const resize = scope.observe(new ResizeObserver(queue)); resize.observe(nav); }
  bindScroller(); render(); update();
  return {
    select, update,
    get value() { return current; },
    setOptions(next) {
      if (scope.disposed) return;
      const focusedId = root.contains(document.activeElement)
        ? (document.activeElement as HTMLElement | null)?.closest<HTMLAnchorElement>('a[data-mk-section]')?.dataset.mkSection
        : undefined;
      opts = { ...opts, ...next };
      if ('scroller' in next) { cancelScroll(); bindScroller(); }
      render();
      if (focusedId) { const target = links().find((link) => link.dataset.mkSection === focusedId && link.getAttribute('aria-disabled') !== 'true') ?? links().find((link) => link.getAttribute('aria-disabled') !== 'true'); if (target) target.focus(); else { scope.attr(root, 'tabindex', root.getAttribute('tabindex')); root.tabIndex = -1; root.focus(); } }
      update();
    },
    destroy() { if (scope.disposed) return; cancelAnimationFrame(frame); cancelScroll(); unbindScroller(); animations.forEach((animation) => animation.kill()); gsap.killTweensOf([...root.querySelectorAll('*')]); scope.dispose(); root.replaceChildren(...original); },
  };
}
