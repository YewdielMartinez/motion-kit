import { normalizeSearch } from '../lib/search.ts';
import {
  blurIn, createCommandSearch, createDialog, createEmptyState, createLoadingButton, createSkeleton, createTabs,
  type CommandItem, type DialogInstance,
} from '@yewdiel21/motion-kit';

type Part = { destroy(): void };

/** The Motion Kit pieces the catalogue is built from (tests swap them for fakes). */
export interface CatalogueParts {
  dialog: (element: HTMLDialogElement) => Part & Pick<DialogInstance, 'open' | 'close'>;
  palette: (host: HTMLElement, items: CommandItem[], onSelect: (id: string) => void) => Part & { open(origin?: HTMLElement | null): void };
  tabs: (list: HTMLElement, onSelect: (index: number) => void) => Part & { select(index: number): void };
  /** `loaded`: its poster is already on screen (the first row paints it from the HTML), so it starts revealed. */
  skeleton: (box: HTMLElement, loaded?: boolean) => Part & { setLoading(loading: boolean): void };
  empty: (host: HTMLElement, onReset: () => void) => Part;
  more: (wrap: HTMLElement) => Part & { run(action: () => unknown): Promise<boolean> };
  reveal: (cards: HTMLElement[]) => void;
}

export interface CatalogueOptions extends Partial<CatalogueParts> {
  /** ms the pointer rests on a card before its live demo mounts. */
  hoverDelay?: number;
  /** ms after the pointer leaves before the live demo goes. */
  leaveDelay?: number;
  /** Live previews loading at once (cards without a poster). */
  maxLoading?: number;
}

const PARTS: CatalogueParts = {
  dialog: element => createDialog(element, { triggers: false, drag: false, autoResize: false }),
  palette: (host, items, onSelect) => createCommandSearch(host, {
    items, shortcut: false, label: 'Buscar componentes', placeholder: 'Buscar un componente…', emptyLabel: 'Ningún componente con ese nombre',
    onSelect: item => onSelect(item.id),
  }),
  tabs: (list, onSelect) => createTabs(list, { onSelect: index => onSelect(index) }),
  skeleton: (box, loaded = false) => createSkeleton(box, { shape: 'image', animation: 'shimmer', label: 'Cargando vista previa', loading: !loaded }),
  empty: (host, onReset) => createEmptyState(host, {
    illustration: 'search', title: 'Sin resultados', description: 'Prueba con otro nombre o cambia de categoría.',
    actions: [{ id: 'reset', label: 'Limpiar búsqueda' }],
    onAction: id => { if (id === 'reset') onReset(); },
  }),
  more: wrap => createLoadingButton(wrap, { compact: true, resetAfter: 700, labels: { loading: 'Cargando más componentes…', success: 'Listo' } }),
  reveal: cards => { blurIn(cards, { stagger: 0.04 }); },
};

interface CardState {
  box: HTMLElement;
  skeletonBox: HTMLElement | null;
  skeleton: (Part & { setLoading(loading: boolean): void }) | null;
  /** The poster image; null when the card has none (or it failed): the card previews live. */
  poster: HTMLImageElement | null;
  frame: HTMLIFrameElement | null;
  /** The frame is still loading (it counts against maxLoading). */
  loading: boolean;
}

/**
 * Enhance the server-rendered catalogue. Cards show a poster image (public/previews, scripts/posters.mjs) behind a
 * Motion Kit skeleton; the live demo (an iframe) mounts only while the pointer rests on a card or it has focus, one at
 * a time, and in the viewer. Cards without a poster preview live, at most `maxLoading` loading at once. Categories are
 * Motion Kit tabs, ⌘K or "/" open a command palette that grows from the search box, "Sin resultados" is an empty
 * state and "Ver más" a loading button.
 */
export function initCatalogue(root: HTMLElement, options: CatalogueOptions = {}): () => void {
  const parts = { ...PARTS, ...options };
  // One live frame loading at a time: each is a whole page on this page's main thread (12 at once cost ~0.5 s of
  // blocking on a mid phone). Cards without a poster are only new components waiting for `pnpm posters --missing`.
  const { hoverDelay = 220, leaveDelay = 350, maxLoading = 1 } = options;
  const document = root.ownerDocument;
  const view = document.defaultView! as Window & typeof globalThis;
  const query = <T extends Element>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing catalogue element: ${selector}`);
    return element;
  };
  const search = query<HTMLInputElement>('[data-search]');
  const searchBox = query<HTMLElement>('[data-search-box]');
  const more = query<HTMLButtonElement>('[data-more]');
  const empty = query<HTMLElement>('[data-empty]');
  const results = query<HTMLElement>('[data-results]');
  const viewer = query<HTMLDialogElement>('[data-viewer]');
  const viewerFrame = query<HTMLIFrameElement>('[data-viewer-frame]');
  const viewerSkeleton = root.querySelector<HTMLElement>('[data-viewer-skeleton]');
  const filterList = query<HTMLElement>('[data-filters]');
  const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')];
  const filters = [...filterList.querySelectorAll<HTMLElement>('[data-filter]')];
  const byName = new Map(cards.map(card => [card.dataset.name!, card]));
  const nearby = new Set<HTMLElement>();
  const abort = new view.AbortController();
  const listen = { signal: abort.signal };
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const id = view.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  };
  const cancel = (id: number | undefined) => { if (id !== undefined) { view.clearTimeout(id); timers.delete(id); } };
  let category = root.dataset.category ?? filters.find(filter => filter.getAttribute('aria-selected') === 'true')?.dataset.filter ?? 'all';
  let limit = Number(root.dataset.pageSize) || 12;
  let opener: HTMLElement | null = null;
  let disposed = false;

  const states = new Map<HTMLElement, CardState>(cards.map(card => {
    const box = card.querySelector<HTMLElement>('[data-preview]')!;
    return [card, { box, skeletonBox: box.querySelector<HTMLElement>('[data-preview-skeleton]'), skeleton: null, poster: box.querySelector<HTMLImageElement>('img[data-poster]'), frame: null, loading: false }];
  }));
  const stateOf = (card: HTMLElement) => states.get(card)!;
  const skeletonOf = (state: CardState) => {
    if (!state.skeleton && state.skeletonBox) state.skeleton = parts.skeleton(state.skeletonBox, !!state.poster?.complete && state.poster.naturalWidth > 0);
    return state.skeleton;
  };

  const resizePreview = (box: HTMLElement) => box.style.setProperty('--preview-scale', String(Math.min((box.clientWidth || 640) / 640, (box.clientHeight || 460) / 460)));
  const resize = typeof view.ResizeObserver === 'function'
    ? new view.ResizeObserver(entries => entries.forEach(entry => resizePreview(entry.target as HTMLElement))) : null;

  // Live frames: one per card at most. Cards without a poster wait in a queue so only `maxLoading` load at once.
  let loadingCount = 0;
  const queue: HTMLElement[] = [];
  const settle = (state: CardState) => {
    if (!state.loading) return;
    state.loading = false;
    loadingCount--;
    pump();
  };
  function attach(card: HTMLElement) {
    const state = stateOf(card);
    if (disposed || card.hidden || viewer.open || state.frame) return;
    const frame = document.createElement('iframe');
    frame.src = `/preview/${encodeURIComponent(card.dataset.name!)}/`;
    frame.title = `Preview de ${card.dataset.name}`;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.addEventListener('load', () => {
      try {
        frame.contentWindow?.postMessage({
          type: 'mk-theme:sync',
          theme: document.documentElement.dataset.mkTheme || 'oled',
          resolved: document.documentElement.dataset.mkMode || 'dark',
        }, '*');
      } catch {}
      frame.dataset.ready = '';
      if (!state.poster) skeletonOf(state)?.setLoading(false);
      settle(state);
    }, { once: true });
    state.frame = frame;
    state.loading = true;
    loadingCount++;
    // Under the open button, so a click on the preview still opens the viewer.
    const button = state.box.querySelector('[data-preview-open]');
    if (button) button.before(frame);
    else state.box.append(frame);
    resizePreview(state.box);
  }
  function detach(card: HTMLElement, force = false) {
    const state = stateOf(card);
    const index = queue.indexOf(card);
    if (index >= 0) queue.splice(index, 1);
    if (!state.frame || (!force && card.contains(document.activeElement))) return;
    state.frame.remove();
    state.frame = null;
    settle(state);
  }
  function pump() {
    while (!disposed && loadingCount < maxLoading && queue.length) attach(queue.shift()!);
  }
  const queueLive = (card: HTMLElement) => {
    const state = stateOf(card);
    if (state.frame || queue.includes(card) || card.hidden || viewer.open) return;
    skeletonOf(state);
    queue.push(card);
    pump();
  };

  // Posters: the image loads when its card comes near; the skeleton gives way when it has.
  const posterReady = new Map<HTMLElement, Promise<void>>();
  function requestPoster(card: HTMLElement): Promise<void> {
    const state = stateOf(card);
    const image = state.poster;
    if (!image) return Promise.resolve();
    let ready = posterReady.get(card);
    if (ready) return ready;
    const skeleton = skeletonOf(state);
    ready = new Promise<void>(done => {
      const loaded = () => { skeleton?.setLoading(false); done(); };
      const failed = () => {
        state.poster = null;
        delete card.dataset.poster;
        done();
        if (nearby.has(card) || card.contains(document.activeElement)) queueLive(card);
      };
      image.addEventListener('load', loaded, { once: true, signal: abort.signal });
      image.addEventListener('error', failed, { once: true, signal: abort.signal });
      if (!image.getAttribute('src')) image.src = image.dataset.src!;
      // The first row's posters start loading from the HTML (src set there): already done, or already failed.
      else if (image.complete) (image.naturalWidth ? loaded : failed)();
    });
    posterReady.set(card, ready);
    return ready;
  }
  const show = (card: HTMLElement) => {
    if (stateOf(card).poster) void requestPoster(card);
    else queueLive(card);
  };

  // Live on hover or focus for poster cards, one at a time.
  let hovered: HTMLElement | null = null;
  let hoverTimer: number | undefined;
  const leaveTimers = new Map<HTMLElement, number>();
  const goLive = (card: HTMLElement) => {
    if (!stateOf(card).poster || card.hidden || viewer.open) return;
    if (hovered && hovered !== card) dropLive(hovered, true);
    hovered = card;
    attach(card);
  };
  function dropLive(card: HTMLElement, force = false) {
    if (!stateOf(card).poster) return;
    if (!force && card.contains(document.activeElement)) return;
    detach(card, true);
    if (hovered === card) hovered = null;
  }

  const observer = typeof view.IntersectionObserver === 'function' ? new view.IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target as HTMLElement;
      if (entry.isIntersecting) { nearby.add(card); if (!card.hidden) show(card); }
      else { nearby.delete(card); if (!stateOf(card).poster) detach(card); }
    }
  }, { rootMargin: '400px 0px' }) : null;

  function refresh() {
    root.dataset.pageSize = String(limit);
    root.dataset.category = category;
    const text = normalizeSearch(search.value.trim());
    let total = 0;
    for (const card of cards) {
      const matched = (category === 'all' || card.dataset.category === category) && card.dataset.searchText!.includes(text);
      const visible = matched && total++ < limit;
      if (!visible && card.contains(document.activeElement)) search.focus({ preventScroll: true });
      card.hidden = !visible;
      if (card.hidden) detach(card, true);
      else if (nearby.has(card) || !observer) show(card);
    }
    empty.hidden = total > 0;
    more.hidden = total <= limit;
    results.textContent = total === 1 ? '1 componente encontrado.' : `${total} componentes encontrados.`;
  }

  // The viewer: the full demo in an iframe, with a skeleton until it has loaded.
  const dialog = parts.dialog(viewer);
  const viewerLoading = viewerSkeleton ? parts.skeleton(viewerSkeleton) : null;
  viewerFrame.addEventListener('load', () => {
    if (viewerFrame.getAttribute('src')) {
      try {
        viewerFrame.contentWindow?.postMessage({
          type: 'mk-theme:sync',
          theme: document.documentElement.dataset.mkTheme || 'oled',
          resolved: document.documentElement.dataset.mkMode || 'dark',
        }, '*');
      } catch {}
      viewerLoading?.setLoading(false);
    }
  }, listen);
  function openViewer(name: string, trigger: HTMLElement | null) {
    if (typeof viewer.showModal !== 'function') return;
    opener = trigger ?? searchBox;
    query<HTMLElement>('[data-viewer-title]').textContent = name;
    query<HTMLAnchorElement>('[data-viewer-docs]').href = `/${encodeURIComponent(name)}/`;
    viewerFrame.title = `Demo de ${name}`;
    viewerLoading?.setLoading(true);
    viewerFrame.src = `/preview/${encodeURIComponent(name)}/?mode=full`;
    cards.forEach(card => detach(card, true));
    hovered = null;
    dialog.open(trigger);
    document.documentElement.classList.add('catalogue-dialog-open');
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof view.Element)) return;
    const trigger = event.target.closest<HTMLElement>('[data-preview-open]');
    if (!trigger || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof viewer.showModal !== 'function') return;
    const name = trigger.closest<HTMLElement>('[data-card]')?.dataset.name;
    if (!name) return;
    event.preventDefault();
    openViewer(name, trigger);
  }, listen);

  for (const card of cards) {
    const { box } = stateOf(card);
    box.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      cancel(leaveTimers.get(card));
      cancel(hoverTimer);
      hoverTimer = later(() => goLive(card), hoverDelay);
    }, listen);
    box.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      cancel(hoverTimer);
      leaveTimers.set(card, later(() => dropLive(card), leaveDelay));
    }, listen);
    card.addEventListener('focusin', () => goLive(card), listen);
  }
  root.addEventListener('focusout', event => {
    const card = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (!card) return;
    view.queueMicrotask(() => {
      if (disposed || card.contains(document.activeElement)) return;
      if (stateOf(card).poster) dropLive(card);
      else if (!nearby.has(card)) detach(card);
    });
  }, listen);

  // Categories: Motion Kit tabs (the selected one survives a back/forward restore).
  for (const filter of filters) filter.setAttribute('aria-selected', String(filter.dataset.filter === category));
  const tabs = parts.tabs(filterList, index => {
    const next = filters[index]?.dataset.filter ?? 'all';
    if (next === category) return;
    category = next;
    limit = 12;
    refresh();
  });

  // The command palette: every entry, grouped by category; choosing one opens it in the viewer once the palette closed.
  const labels = new Map(filters.map(filter => [filter.dataset.filter!, filter.textContent!.trim()]));
  const items: CommandItem[] = cards.map(card => ({
    id: card.dataset.name!,
    label: card.dataset.name!,
    group: labels.get(card.dataset.category!) ?? 'Componentes',
    keywords: [card.querySelector('.piece-description')?.textContent?.trim() ?? ''],
  }));
  const paletteHost = query<HTMLElement>('[data-palette-host]');
  let chosen: string | null = null;
  const palette = parts.palette(paletteHost, items, id => { chosen = id; });
  paletteHost.addEventListener('mk:close', () => {
    const name = chosen;
    chosen = null;
    if (!name) return;
    const card = byName.get(name);
    openViewer(name, card && !card.hidden ? card.querySelector<HTMLElement>('[data-preview-open]') : null);
  }, listen);
  const openPalette = () => { if (!viewer.open) palette.open(searchBox); };
  const paletteButton = query<HTMLButtonElement>('[data-palette]');
  const shortcut = paletteButton.querySelector('kbd');
  if (shortcut && /Mac|iPhone|iPad/.test(view.navigator.platform)) shortcut.textContent = '⌘K';
  paletteButton.addEventListener('click', event => { event.preventDefault(); openPalette(); }, listen);
  document.addEventListener('keydown', event => {
    const target = document.activeElement;
    const typing = !!target?.matches('input, textarea, select, [contenteditable="true"]');
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openPalette();
    } else if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !typing && !viewer.open) {
      event.preventDefault();
      openPalette();
    }
  }, listen);

  // "Sin resultados" and "Ver más".
  const reset = () => {
    search.value = '';
    limit = 12;
    category = 'all';
    tabs.select(0);
    refresh();
    search.focus();
  };
  const emptyState = parts.empty(query<HTMLElement>('[data-empty-state]'), reset);
  const moreButton = parts.more(root.querySelector<HTMLElement>('[data-more-wrap]') ?? more);
  more.addEventListener('click', () => {
    const previous = new Set(cards.filter(card => !card.hidden));
    limit += 12;
    refresh();
    const added = cards.filter(card => !card.hidden && !previous.has(card));
    const loaded = Promise.all(added.map(requestPoster));
    parts.reveal(added);
    void moreButton.run(() => Promise.race([loaded, new Promise(done => later(() => done(undefined), 1500))]));
    added[0]?.querySelector<HTMLElement>('[data-preview-open]')?.focus({ preventScroll: true });
  }, listen);
  search.addEventListener('input', () => { limit = 12; refresh(); }, listen);

  viewer.addEventListener('mk:closed', () => {
    viewerFrame.removeAttribute('src');
    document.documentElement.classList.remove('catalogue-dialog-open');
    opener?.focus({ preventScroll: true });
    nearby.forEach(card => { if (!card.hidden && !stateOf(card).poster) queueLive(card); });
  }, listen);
  view.addEventListener('message', event => {
    if (viewer.open && event.origin === view.location.origin && event.source === viewerFrame.contentWindow && event.data?.type === 'mk-preview:escape') dialog.close();
  }, listen);

  refresh();
  for (const card of cards) { observer?.observe(card); resize?.observe(stateOf(card).box); }
  return () => {
    if (disposed) return;
    disposed = true;
    abort.abort();
    timers.forEach(id => view.clearTimeout(id));
    timers.clear();
    observer?.disconnect();
    resize?.disconnect();
    cards.forEach(card => detach(card, true));
    for (const state of states.values()) state.skeleton?.destroy();
    viewerLoading?.destroy();
    for (const part of [dialog, palette, tabs, emptyState, moreButton]) part.destroy();
    viewerFrame.removeAttribute('src');
    document.documentElement.classList.remove('catalogue-dialog-open');
  };
}
