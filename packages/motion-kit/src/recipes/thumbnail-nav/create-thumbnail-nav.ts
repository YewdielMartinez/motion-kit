import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { wrap } from '../../core/math';
import { inert, type Instance } from '../../core/types';

export interface ThumbnailNavOptions {
  index?: number;
  label?: string;
  /** Seconds for expansion and panel entry. */
  duration?: number;
  onSelect?: (index: number, item: HTMLElement) => void;
}

export interface ThumbnailNavInstance extends Instance {
  open(): void;
  close(): void;
  toggle(): void;
  select(index: number): void;
  readonly index: number;
  readonly expanded: boolean;
}

let panelSequence = 0;

/** A category disclosure with stacked previews, real links and complete keyboard navigation. */
export function createThumbnailNav(root: HTMLElement | null, options: ThumbnailNavOptions = {}): ThumbnailNavInstance {
  const items = root ? [...root.querySelectorAll<HTMLElement>('[data-mk-thumbnail-item]')] : [];
  if (!root || !items.length || typeof document === 'undefined') return inert({ open() {}, close() {}, toggle() {}, select() {}, index: 0, expanded: false });
  registerMotion();
  const scope = createScope();
  const original = [...root.childNodes];
  const duration = Math.max(0, options.duration ?? 0.5);
  const disabled = (item: HTMLElement) => item.matches(':disabled, [aria-disabled="true"]');
  const name = (item: HTMLElement) => item.dataset.mkLabel ?? item.textContent?.trim() ?? '';
  let index = 0;
  let expanded = false;
  let animation: gsap.core.Tween | undefined;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mk-thumbnail-nav__toggle';
  button.setAttribute('aria-expanded', 'false');
  const preview = document.createElement('span');
  preview.className = 'mk-thumbnail-nav__preview';
  preview.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('span');
  copy.className = 'mk-thumbnail-nav__copy';
  const kicker = document.createElement('span');
  kicker.className = 'mk-thumbnail-nav__kicker';
  kicker.textContent = options.label ?? root.dataset.mkLabel ?? 'Categoría';
  const label = document.createElement('span');
  label.className = 'mk-thumbnail-nav__label';
  copy.append(kicker, label);
  const arrow = document.createElement('span');
  arrow.className = 'mk-thumbnail-nav__chevron';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '⌄';
  button.append(preview, copy, arrow);
  const panel = document.createElement('div');
  panel.className = 'mk-thumbnail-nav__panel';
  panel.id = `mk-thumbnail-panel-${++panelSequence}`;
  while (document.getElementById(panel.id)) panel.id = `mk-thumbnail-panel-${++panelSequence}`;
  panel.hidden = true;
  panel.inert = true;
  button.setAttribute('aria-controls', panel.id);
  panel.append(...original);
  root.replaceChildren(button, panel);
  scope.add(() => root.replaceChildren(...original));
  scope.attr(root, 'class', `${root.className} mk-thumbnail-nav`.trim());
  scope.attr(root, 'style', root.getAttribute('style'));
  root.style.setProperty('--mk-thumbnail-nav-duration', `${duration}s`);
  scope.attr(root, 'data-mk-ready', '');

  const updatePreview = () => {
    label.textContent = name(items[index]!);
    button.setAttribute('aria-label', `${kicker.textContent}: ${label.textContent}`);
    preview.replaceChildren();
    for (let offset = 0; offset < Math.min(3, items.length); offset++) {
      const item = items[wrap(index + offset, items.length)]!;
      const thumb = document.createElement('span');
      thumb.className = 'mk-thumbnail-nav__thumb';
      thumb.style.setProperty('--mk-thumbnail-order', String(offset));
      const source = item.querySelector('img');
      if (source) {
        const image = source.cloneNode(false) as HTMLImageElement;
        image.removeAttribute('id');
        image.alt = '';
        thumb.append(image);
      } else thumb.textContent = name(item).slice(0, 1);
      preview.append(thumb);
    }
  };
  const focusItem = (candidate: number, direction = 1) => {
    for (let attempt = 0; attempt < items.length; attempt++) {
      const current = items[wrap(candidate, items.length)]!;
      if (!disabled(current)) { current.focus(); return; }
      candidate += direction;
    }
  };
  const close = (restoreFocus = panel.contains(document.activeElement)) => {
    if (scope.disposed || !expanded) return;
    expanded = false;
    button.setAttribute('aria-expanded', 'false');
    scope.attr(root, 'data-mk-expanded', null);
    panel.inert = true;
    animation?.kill();
    if (restoreFocus) button.focus();
    if (reduced() || duration === 0) panel.hidden = true;
    else animation = gsap.to(panel, { autoAlpha: 0, y: 10, scale: 0.98, duration: duration * 0.6, ease: 'power3.out', overwrite: true, onComplete: () => { panel.hidden = true; } });
  };
  const open = () => {
    if (scope.disposed || expanded) return;
    expanded = true;
    panel.hidden = false;
    panel.inert = false;
    button.setAttribute('aria-expanded', 'true');
    scope.attr(root, 'data-mk-expanded', '');
    animation?.kill();
    if (reduced() || duration === 0) gsap.set(panel, { autoAlpha: 1, y: 0, scale: 1 });
    else animation = gsap.fromTo(panel, { autoAlpha: 0, y: 12, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration, ease: 'power3.out', overwrite: true });
  };
  const select = (next: number, notify = true) => {
    if (scope.disposed || !Number.isFinite(next)) return false;
    const candidate = wrap(Math.round(next), items.length);
    const item = items[candidate]!;
    if (disabled(item)) return false;
    if (notify && !root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, cancelable: true, detail: { index: candidate, item } }))) return false;
    index = candidate;
    items.forEach((entry, position) => scope.attr(entry, 'aria-current', position === index ? 'page' : null));
    updatePreview();
    if (notify) options.onSelect?.(index, item);
    return true;
  };
  scope.on(button, 'click', () => { if (expanded) close(); else open(); });
  scope.on(root, 'click', (event) => {
    const item = (event.target as Element).closest<HTMLElement>('[data-mk-thumbnail-item]');
    if (!item || !items.includes(item)) return;
    if (!select(items.indexOf(item))) { event.preventDefault(); return; }
    close(true);
  });
  scope.on(root, 'keydown', (event) => {
    if (event.key === 'Escape' && expanded) { event.preventDefault(); event.stopPropagation(); close(true); return; }
    const current = items.indexOf(document.activeElement as HTMLElement);
    const onTrigger = document.activeElement === button;
    const direction = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if ((!direction && event.key !== 'Home' && event.key !== 'End') || (!onTrigger && current < 0)) return;
    event.preventDefault();
    open();
    const candidate = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : onTrigger ? index : current + direction;
    focusItem(candidate, event.key === 'End' ? -1 : direction || 1);
  });
  scope.on(root, 'focusout', (event) => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
    scope.timeout(() => { if (!scope.disposed && !root.contains(document.activeElement)) close(false); }, 0);
  });
  scope.on(document, 'pointerdown', (event) => { if (event.target instanceof Node && !root.contains(event.target)) close(false); });
  scope.add(() => animation?.kill());
  const initial = options.index ?? Math.max(0, items.findIndex((item) => item.getAttribute('aria-current') === 'page'));
  const enabled = items.findIndex((item) => !disabled(item));
  if (!select(initial, false)) {
    if (enabled >= 0) select(enabled, false);
    else { updatePreview(); button.disabled = true; }
  }
  return { open, close: () => close(), toggle: () => { if (expanded) close(); else open(); }, select: (next) => { select(next); }, get index() { return index; }, get expanded() { return expanded; }, destroy: () => scope.dispose() };
}
