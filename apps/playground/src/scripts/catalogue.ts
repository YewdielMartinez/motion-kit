import { normalizeSearch } from '../lib/search.ts';
import { createDialog, type DialogInstance } from '@yewdiel21/motion-kit';

interface CatalogueOptions {
  dialogFactory?: (element: HTMLDialogElement) => Pick<DialogInstance, 'open' | 'close' | 'destroy'>;
}

/** Enhance the server-rendered catalogue without loading off-screen demo runtimes. */
export function initCatalogue(root: HTMLElement, { dialogFactory = element => createDialog(element, { triggers: false, drag: false, autoResize: false }) }: CatalogueOptions = {}): () => void {
  const document = root.ownerDocument;
  const view = document.defaultView! as Window & typeof globalThis;
  const query = <T extends Element>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing catalogue element: ${selector}`);
    return element;
  };
  const search = query<HTMLInputElement>('[data-search]');
  const more = query<HTMLButtonElement>('[data-more]');
  const empty = query<HTMLElement>('[data-empty]');
  const results = query<HTMLElement>('[data-results]');
  const viewer = query<HTMLDialogElement>('[data-viewer]');
  const viewerFrame = query<HTMLIFrameElement>('[data-viewer-frame]');
  const dialog = dialogFactory(viewer);
  const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')];
  const filters = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const nearby = new Set<HTMLElement>();
  const abort = new view.AbortController();
  const options = { signal: abort.signal };
  let category = filters.find(filter => filter.getAttribute('aria-pressed') === 'true')?.dataset.filter ?? 'all';
  let limit = Number(root.dataset.pageSize) || 12;
  let opener: HTMLElement | null = null;
  let disposed = false;

  const resizePreview = (box: HTMLElement) => box.style.setProperty('--preview-scale', String(Math.min((box.clientWidth || 640) / 640, (box.clientHeight || 460) / 460)));
  const resize = typeof view.ResizeObserver === 'function'
    ? new view.ResizeObserver(entries => entries.forEach(entry => resizePreview(entry.target as HTMLElement))) : null;

  function mount(card: HTMLElement) {
    const box = card.querySelector<HTMLElement>('[data-preview]')!;
    if (disposed || card.hidden || viewer.open || box.querySelector('iframe')) return;
    const frame = document.createElement('iframe');
    frame.src = `/preview/${encodeURIComponent(card.dataset.name!)}/`;
    frame.title = `Preview de ${card.dataset.name}`;
    frame.loading = 'lazy';
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    box.append(frame);
    resizePreview(box);
  }

  function unmount(card: HTMLElement, force = false) {
    if (force || !card.contains(document.activeElement)) card.querySelector('[data-preview] iframe')?.remove();
  }

  const observer = typeof view.IntersectionObserver === 'function' ? new view.IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target as HTMLElement;
      if (entry.isIntersecting) { nearby.add(card); mount(card); }
      else { nearby.delete(card); unmount(card); }
    }
  }, { rootMargin: '180px 0px' }) : null;

  function refresh() {
    root.dataset.pageSize = String(limit);
    const text = normalizeSearch(search.value.trim());
    let total = 0;
    for (const card of cards) {
      const matched = (category === 'all' || card.dataset.category === category) && card.dataset.searchText!.includes(text);
      const visible = matched && total++ < limit;
      if (!visible && card.contains(document.activeElement)) search.focus({ preventScroll: true });
      card.hidden = !visible;
      if (card.hidden) unmount(card, true);
      else if (nearby.has(card) || !observer) mount(card);
    }
    empty.hidden = total > 0;
    more.hidden = total <= limit;
    results.textContent = total === 1 ? '1 componente encontrado.' : `${total} componentes encontrados.`;
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof view.Element)) return;
    const trigger = event.target.closest<HTMLElement>('[data-preview-open]');
    if (!trigger || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof viewer.showModal !== 'function') return;
    const name = trigger.closest<HTMLElement>('[data-card]')?.dataset.name;
    if (!name) return;
    event.preventDefault();
    opener = trigger;
    query<HTMLElement>('[data-viewer-title]').textContent = name;
    query<HTMLAnchorElement>('[data-viewer-docs]').href = `/${encodeURIComponent(name)}/`;
    viewerFrame.title = `Demo de ${name}`;
    viewerFrame.src = `/preview/${encodeURIComponent(name)}/?mode=full`;
    dialog.open(trigger);
    document.documentElement.classList.add('catalogue-dialog-open');
    cards.forEach(card => unmount(card, true));
  }, options);

  search.addEventListener('input', () => { limit = 12; refresh(); }, options);
  for (const filter of filters) filter.addEventListener('click', () => {
    category = filter.dataset.filter!;
    limit = 12;
    filters.forEach(other => other.setAttribute('aria-pressed', String(other === filter)));
    refresh();
  }, options);
  more.addEventListener('click', () => {
    const previous = new Set(cards.filter(card => !card.hidden));
    limit += 12;
    refresh();
    cards.find(card => !card.hidden && !previous.has(card))?.querySelector<HTMLElement>('[data-preview-open]')?.focus({ preventScroll: true });
  }, options);
  query<HTMLButtonElement>('[data-reset]').addEventListener('click', () => {
    search.value = '';
    filters.find(filter => filter.dataset.filter === 'all')!.click();
    search.focus();
  }, options);
  viewer.addEventListener('mk:closed', () => {
    viewerFrame.removeAttribute('src');
    document.documentElement.classList.remove('catalogue-dialog-open');
    opener?.focus({ preventScroll: true });
    nearby.forEach(mount);
  }, options);
  view.addEventListener('message', event => {
    if (viewer.open && event.origin === view.location.origin && event.source === viewerFrame.contentWindow && event.data?.type === 'mk-preview:escape') dialog.close();
  }, options);
  document.addEventListener('keydown', event => {
    const target = document.activeElement;
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !viewer.open && !target?.matches('input, textarea, select, [contenteditable="true"]')) {
      event.preventDefault();
      search.focus();
    }
  }, options);
  root.addEventListener('focusout', event => {
    const card = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (card) view.queueMicrotask(() => { if (!disposed && !nearby.has(card)) unmount(card); });
  }, options);

  refresh();
  for (const card of cards) { observer?.observe(card); resize?.observe(card.querySelector('[data-preview]')!); }
  return () => {
    if (disposed) return;
    disposed = true;
    abort.abort();
    observer?.disconnect();
    resize?.disconnect();
    cards.forEach(card => unmount(card, true));
    dialog.destroy();
    viewerFrame.removeAttribute('src');
    document.documentElement.classList.remove('catalogue-dialog-open');
  };
}
