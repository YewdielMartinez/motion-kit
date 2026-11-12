import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn } from '../../motion/micro';
import { morphClose, morphOpen, releaseShared, showOrigin } from '../../motion/morph';
import { fadeBackdrop, openModal } from '../../motion/surface';
import { createScrollArea } from '../scroll-area/engine';
import { matchScore } from './match';

/*
 * Command search: a command palette in a modal <dialog> on Melonmind's dark
 * glass. ⌘K / Ctrl+K or a [data-mk-command-open] button opens it; it grows out
 * of the button that opened it (motion/morph.ts container transform: the
 * button's colour fades into the panel, the shape travels .7 s) and folds back
 * into it on close. Typing filters by fuzzy
 * match with the letters marked (as text); results are grouped. A pill glides
 * under the active result on the swing curve; arrows, Home and End move it,
 * Enter picks it (onSelect, mk:select; an href navigates), Escape closes and
 * focus goes back. Combobox + listbox semantics with aria-activedescendant.
 * Long results scroll under the kit's scroll-area bar, kept light on the glass.
 * Server search: onQueryChange / mk:query report the typed query (optionally
 * debounced); `filter: false` shows setItems() results as given; `loading`
 * turns the glass into a spinner, shows skeleton rows instead of "no results"
 * and sets aria-busy. setItems keeps the query, the focus and the active id.
 */

export interface CommandItem {
  id: string;
  label: string;
  /** Section title (e.g. 'Páginas'). */
  group?: string;
  /** Extra words that also match. */
  keywords?: string[];
  /** Small text on the right (a shortcut, a path). */
  hint?: string;
  /** Navigate here when chosen (unless mk:select is cancelled). */
  href?: string;
  /** A short glyph shown before the label (default →). */
  icon?: string;
}

/**
 * Texts the palette writes or announces. `{count}` is replaced. Without them
 * the Spanish defaults (with their plurals) are used.
 */
export interface CommandSearchLabels {
  /** Accessible name of the results list (default 'Resultados'). */
  results?: string;
  /** Announced result count (default '{count} resultado' / '{count} resultados'). */
  count?: string;
  /** Announced while `loading` (default 'Buscando…'). */
  loading?: string;
  /** Footer hint for the arrows (default 'Navegar'). */
  navigate?: string;
  /** Footer hint for Enter (default 'Seleccionar'). */
  select?: string;
}

export interface CommandSearchOptions {
  items?: CommandItem[];
  placeholder?: string;
  emptyLabel?: string;
  /** Accessible name of the palette. */
  label?: string;
  /** ⌘K / Ctrl+K opens it (default true). */
  shortcut?: boolean;
  /** Most results shown (default 50). */
  limit?: number;
  /**
   * Filter and rank the items by the query (default true). false: the items are
   * already the results (e.g. from a server) and are shown in the given order.
   */
  filter?: boolean;
  /** Mark the matched letters (default: the value of `filter`). */
  highlight?: boolean;
  /** Results are on their way: a spinner in the field, skeleton rows instead of the empty state, aria-busy. */
  loading?: boolean;
  /** Wait this many ms of quiet typing before onQueryChange / mk:query (default 0: every change). */
  debounce?: number;
  /** Texts for another language (see CommandSearchLabels). */
  labels?: CommandSearchLabels;
  /** The typed query (also mk:query {query}); '' when a reopen clears it. */
  onQueryChange?: (query: string) => void;
  onSelect?: (item: CommandItem) => void;
  onOpenChange?: (open: boolean) => void;
}

export interface CommandSearchInstance extends Instance {
  /** `origin`: the control it grows from; omitted, the clicked or on-screen trigger; null, none (scale-in). */
  open(origin?: HTMLElement | null): void;
  close(): void;
  /** Replace the items in place: the query, the focus and (by id) the active result stay. */
  setItems(items: CommandItem[]): void;
  setLoading(loading: boolean): void;
  readonly isOpen: boolean;
  readonly query: string;
  readonly loading: boolean;
}

const SEARCH_ICON =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" data-mk-command-glass><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" data-mk-command-spinner><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-dasharray="36 15"/></svg>';
/** Widths of the skeleton rows shown while loading with nothing to show yet. */
const BONES = ['58%', '72%', '44%'];
let sequence = 0;

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  if (text !== undefined) element.textContent = text;
  return element;
};

/** `text` with the ranges wrapped in <mark>, built as text nodes. */
function marked(text: string, ranges: Array<[number, number]>) {
  const fragment = document.createDocumentFragment();
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) fragment.append(text.slice(at, start));
    fragment.append(el('mark', {}, text.slice(start, end)));
    at = end;
  }
  if (at < text.length) fragment.append(text.slice(at));
  return fragment;
}

export function createCommandSearch(root: HTMLElement | null, options: CommandSearchOptions = {}): CommandSearchInstance {
  if (!root) return inert({ open() {}, close() {}, setItems() {}, setLoading() {}, isOpen: false, query: '', loading: false });
  registerMotion();
  const scope = createScope();
  const uid = `mk-command-${++sequence}`;
  let items = [...(options.items ?? [])];
  const limit = Number.isFinite(options.limit) && options.limit! > 0 ? Math.floor(options.limit!) : 50;
  const filtering = options.filter !== false;
  const highlight = options.highlight ?? filtering;
  const wait = Number.isFinite(options.debounce) && options.debounce! > 0 ? options.debounce! : 0;
  const labels = options.labels ?? {};
  const emptyText = options.emptyLabel ?? 'Sin resultados';
  let loading = Boolean(options.loading);

  const dialog = el('dialog', { 'data-mk-command': '', 'aria-label': options.label ?? 'Buscar' }) as HTMLDialogElement;
  const panel = el('div', { 'data-mk-command-panel': '' });
  const field = el('div', { 'data-mk-command-field': '' });
  const glass = el('span', { 'data-mk-command-icon': '', 'aria-hidden': 'true' });
  glass.innerHTML = SEARCH_ICON;
  const input = el('input', {
    type: 'text',
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': `${uid}-list`,
    'aria-autocomplete': 'list',
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: options.placeholder ?? 'Buscar…',
    'aria-label': options.label ?? 'Buscar',
  });
  field.append(glass, input);
  const list = el('div', { 'data-mk-command-list': '', role: 'listbox', id: `${uid}-list`, 'aria-label': labels.results ?? 'Resultados' });
  const pill = el('span', { 'data-mk-command-pill': '', 'aria-hidden': 'true' });
  const empty = el('p', { 'data-mk-command-empty': '' }, emptyText);
  empty.hidden = true;
  // Skeleton rows: what the results will look like, while there is nothing to show yet.
  const skeleton = el('div', { 'data-mk-command-skeleton': '', 'aria-hidden': 'true' });
  for (const width of BONES) {
    const row = el('div', { 'data-mk-command-bone-row': '' });
    const line = el('span', { 'data-mk-command-bone': '' });
    line.style.width = width;
    row.append(el('span', { 'data-mk-command-bone': 'dot' }), line);
    skeleton.append(row);
  }
  skeleton.hidden = true;
  const live = el('span', { class: 'mk-sr-only', role: 'status' });
  const footer = el('footer', { 'data-mk-command-footer': '', 'aria-hidden': 'true' });
  footer.append(el('kbd', {}, '↑'), el('kbd', {}, '↓'), el('span', {}, labels.navigate ?? 'Navegar'), el('kbd', {}, '↵'), el('span', {}, labels.select ?? 'Seleccionar'));
  const scroller = el('div', { 'data-mk-command-scroll': '' });
  scroller.append(pill, list, skeleton, empty);
  panel.append(field, scroller, footer, live);
  dialog.append(panel);
  root.append(dialog);
  scope.add(() => dialog.remove());
  scope.attr(root, 'data-mk-ready', '');
  // The bar runs between the field and the footer; the input keeps the focus, so it is not a tab stop.
  const area = createScrollArea(panel, { viewport: scroller, axis: 'y', focusable: false, decorative: true });
  scope.add(() => area.destroy());

  let isOpen = false;
  let opener: HTMLElement | null = null;
  /** The control the panel grows from and folds back into. */
  let from: HTMLElement | null = null;
  let closing = false;
  let backdropOut: Animation | null = null;
  const onScreen = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const originFor = (given: HTMLElement | null | undefined) => {
    if (given !== undefined) return given;
    const trigger = root.querySelector<HTMLElement>('[data-mk-command-open]');
    return trigger && onScreen(trigger) ? trigger : null;
  };
  let shown: CommandItem[] = [];
  let active = -1;
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf(pill);
  });

  const options_ = () => [...list.querySelectorAll<HTMLElement>('[role="option"]')];
  const movePill = (animate: boolean) => {
    const option = options_()[active];
    if (!option) {
      pill.style.opacity = '0';
      return;
    }
    const box = { y: option.offsetTop, height: option.offsetHeight, width: option.offsetWidth, x: option.offsetLeft };
    if (!animate || reduced() || pill.style.opacity === '0') {
      gsap.set(pill, box);
      pill.style.opacity = '1';
      return;
    }
    keep(gsap.to(pill, { ...box, duration: 0.3, ease: EASE.swatch, overwrite: 'auto' }));
  };

  const setActive = (index: number, animate = true) => {
    const all = options_();
    if (!all.length) {
      active = -1;
      input.removeAttribute('aria-activedescendant');
      movePill(false);
      return;
    }
    active = (index + all.length) % all.length;
    all.forEach((option, i) => option.setAttribute('aria-selected', String(i === active)));
    input.setAttribute('aria-activedescendant', all[active]!.id);
    all[active]!.scrollIntoView?.({ block: 'nearest' });
    movePill(animate);
  };

  /** Empty state, skeleton rows, aria-busy and the announcement, from the results and `loading`. */
  const paintState = () => {
    const count = shown.length;
    root.toggleAttribute('data-mk-loading', loading);
    dialog.toggleAttribute('data-mk-loading', loading);
    if (loading) list.setAttribute('aria-busy', 'true');
    else list.removeAttribute('aria-busy');
    // While results are on their way, "no results" would be a lie: the skeleton stands in.
    empty.hidden = count > 0 || loading;
    skeleton.hidden = count > 0 || !loading;
    live.textContent = loading
      ? (labels.loading ?? 'Buscando…')
      : count
        ? fill(labels.count ?? `{count} ${count === 1 ? 'resultado' : 'resultados'}`, { count })
        : emptyText;
  };

  /**
   * `stay`: the items changed under the same query (setItems), so the active
   * result stays by id and only rows that are new blur in; a new query starts
   * again at the top.
   */
  const render = (animate: boolean, stay = false) => {
    const query = input.value;
    const activeId = stay ? shown[active]?.id : undefined;
    const before = stay ? new Set(shown.map((item) => item.id)) : null;
    const scored = filtering
      ? items
          .map((item, order) => {
            const own = matchScore(query, item.label);
            const extra = own ? null : [item.group ?? '', ...(item.keywords ?? [])].map((word) => matchScore(query, word)).find(Boolean);
            const result = own ?? (extra ? { score: extra.score - 20, ranges: [] as Array<[number, number]> } : null);
            return result ? { item, order, ...result } : null;
          })
          .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      : // The server already chose and ordered them: show them as given, marking what matches.
        items.map((item, order) => ({ item, order, score: 0, ranges: (highlight && matchScore(query, item.label)?.ranges) || [] }));
    if (filtering && query.trim()) scored.sort((a, b) => b.score - a.score || a.order - b.order);
    if (!highlight) for (const entry of scored) entry.ranges = [];
    const top = scored.slice(0, limit);
    shown = top.map((entry) => entry.item);
    list.replaceChildren();
    const groups = new Map<string, HTMLElement>();
    top.forEach((entry, i) => {
      const name = entry.item.group ?? '';
      let group = groups.get(name);
      if (!group) {
        group = el('div', { role: 'group', 'data-mk-command-group': '' });
        if (name) {
          const title = el('div', { 'data-mk-command-group-label': '', id: `${uid}-g${groups.size}` }, name);
          group.setAttribute('aria-labelledby', title.id);
          group.append(title);
        }
        groups.set(name, group);
        list.append(group);
      }
      const option = el('div', { role: 'option', id: `${uid}-o${i}`, 'data-mk-command-item': '', 'data-mk-index': String(i), 'aria-selected': 'false' });
      option.append(el('span', { 'data-mk-command-arrow': '', 'aria-hidden': 'true' }, entry.item.icon ?? '→'));
      const label = el('span', { 'data-mk-command-label': '' });
      label.append(marked(entry.item.label, entry.ranges));
      option.append(label);
      if (entry.item.hint) option.append(el('span', { 'data-mk-command-hint': '' }, entry.item.hint));
      group.append(option);
    });
    // Options were built in score order but sit under their group: index them in document order.
    shown = options_().map((option, i) => {
      const item = top[Number(option.dataset.mkIndex)]!.item;
      option.dataset.mkIndex = String(i);
      option.id = `${uid}-o${i}`;
      return item;
    });
    paintState();
    const kept = activeId === undefined ? -1 : shown.findIndex((item) => item.id === activeId);
    setActive(Math.max(0, kept), false);
    if (!animate) return;
    const rows = options_().filter((_, i) => !before || !before.has(shown[i]!.id));
    if (rows.length) keep(blurIn(rows.slice(0, 12), { stagger: 0.025, duration: 0.35 }));
  };

  // onQueryChange / mk:query: every change, or after `debounce` ms of quiet.
  let said = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const announce = () => {
    timer = undefined;
    const query = input.value;
    if (query === said) return;
    said = query;
    options.onQueryChange?.(query);
    root.dispatchEvent(new CustomEvent('mk:query', { bubbles: true, detail: { query } }));
  };
  const cancelQuery = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const queueQuery = () => {
    cancelQuery();
    if (wait) timer = setTimeout(announce, wait);
    else announce();
  };
  scope.add(cancelQuery);
  paintState();
  scope.add(() => {
    root.removeAttribute('data-mk-loading');
  });

  const finish = () => {
    backdropOut?.cancel();
    backdropOut = null;
    if (dialog.open) dialog.close();
    showOrigin(from);
    releaseShared(from);
    from = null;
    closing = false;
    isOpen = false;
    options.onOpenChange?.(false);
    root.dispatchEvent(new CustomEvent('mk:close', { bubbles: true }));
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  };

  const open = (origin?: HTMLElement | null) => {
    if (scope.disposed || isOpen) return;
    const focused = document.activeElement;
    opener = focused instanceof HTMLElement && focused !== document.body ? focused : null;
    from = originFor(origin);
    isOpen = true;
    input.value = '';
    // A reopen starts empty: tell the app, so server results follow the field.
    cancelQuery();
    announce();
    openModal(dialog);
    // The rows grow with the panel: no entrance of their own on open.
    render(false);
    area.refresh();
    input.focus();
    void fadeBackdrop(dialog, 'in');
    morphOpen(panel, from, { hideOrigin: true });
    options.onOpenChange?.(true);
    root.dispatchEvent(new CustomEvent('mk:open', { bubbles: true, detail: { origin: from } }));
  };

  const close = () => {
    if (!isOpen || closing) return;
    closing = true;
    cancelQuery();
    // The backdrop fades with the fold; finish() drops this animation once the dialog is closed.
    if (!reduced() && typeof dialog.animate === 'function') {
      try {
        backdropOut = dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'linear', fill: 'forwards', pseudoElement: '::backdrop' });
      } catch {
        backdropOut = null;
      }
    }
    morphClose(panel, from, finish);
  };

  const choose = (index: number) => {
    const item = shown[index];
    if (!item) return;
    const event = new CustomEvent('mk:select', { bubbles: true, cancelable: true, detail: { item } });
    options.onSelect?.(item);
    const go = root.dispatchEvent(event) && item.href;
    close();
    if (go) location.assign(item.href!);
  };

  scope.on(input, 'input', () => {
    render(false);
    queueQuery();
  });
  scope.on(input, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const count = options_().length;
    const moves: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: count - 1 };
    if (key in moves && count) {
      event.preventDefault();
      setActive(moves[key]!);
    } else if (key === 'Enter') {
      event.preventDefault();
      choose(active);
    }
  });
  scope.on(list, 'pointermove', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option) {
      const index = Number(option.dataset.mkIndex);
      if (index !== active) setActive(index);
    }
  });
  scope.on(list, 'click', (event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>('[role="option"]');
    if (option) choose(Number(option.dataset.mkIndex));
  });
  scope.on(dialog, 'cancel', (event) => {
    event.preventDefault();
    close();
  });
  scope.on(dialog, 'click', (event) => {
    if (event.target === dialog) close();
  });
  scope.on(root, 'click', (event) => {
    const trigger = (event.target as Element | null)?.closest('[data-mk-command-open]');
    if (trigger && root.contains(trigger)) {
      event.preventDefault();
      open(trigger as HTMLElement);
    }
  });
  if (options.shortcut !== false) {
    scope.on(document, 'keydown', (event) => {
      const key = event as KeyboardEvent;
      if ((key.metaKey || key.ctrlKey) && key.key.toLowerCase() === 'k') {
        key.preventDefault();
        if (isOpen) close();
        else open();
      }
    });
  }
  scope.add(() => {
    backdropOut?.cancel();
    showOrigin(from);
    releaseShared(from);
    if (dialog.open) dialog.close();
  });

  return {
    open,
    close,
    setItems(next) {
      items = [...next];
      if (isOpen) render(true, true);
    },
    setLoading(next) {
      if (loading === Boolean(next)) return;
      loading = Boolean(next);
      paintState();
    },
    get isOpen() {
      return isOpen;
    },
    get query() {
      return input.value;
    },
    get loading() {
      return loading;
    },
    destroy: () => scope.dispose(),
  };
}
