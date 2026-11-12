import { entrances } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { revealFrom, type RevealHandle } from '../../motion/reveal';

/*
 * navigation: seven desktop styles named after how they look (sidebar, pills,
 * dock, card, rail, wash, magnify) and one glass bar on phones, all in CSS (nav.css). The
 * engine marks the current page (aria-current="page"), switches styles (and can
 * remember the choice), and on start can reveal the
 * app shell from the first button.
 * Parts: .mk-nav__buttons .mk-nav__button (data-mk-value or href), .mk-nav__button--first,
 * .mk-nav__actions with buttons and an optional user chip (.mk-nav__user: .mk-nav__avatar + .mk-nav__name).
 */

export const NAV_STYLES = ['sidebar', 'pills', 'dock', 'card', 'rail', 'wash', 'magnify'] as const;
export type NavStyle = (typeof NAV_STYLES)[number];
/** The names before 0.15, still accepted: each turns into the style it always was. */
export const NAV_STYLE_ALIASES = { clasica: 'sidebar', bonita: 'pills', guapa: 'card', tasks: 'rail', melon: 'wash', tunnel: 'magnify' } as const satisfies Record<string, NavStyle>;
export type NavStyleAlias = keyof typeof NAV_STYLE_ALIASES;
/** A style name (new or old) as one of NAV_STYLES, or undefined. */
export const toNavStyle = (value: unknown): NavStyle | undefined =>
  NAV_STYLES.includes(value as NavStyle) ? (value as NavStyle) : (NAV_STYLE_ALIASES as Record<string, NavStyle>)[value as string];

export interface NavOptions {
  /** Default: the saved one (storageKey), else the mk-nav--<style> class in the markup, else 'pills'. Old names (clasica…) work too. */
  style?: NavStyle | NavStyleAlias;
  /** The accent variant: the current page in primary-container. */
  accent?: boolean;
  /** Divider lines of sidebar, magnify, wash and the first button (default true; data-mk-dividers="false" in the markup also turns them off). */
  dividers?: boolean;
  /** Reveal the shell from the first button when the nav starts (off by default). */
  reveal?: boolean;
  /** Remember the chosen style in localStorage under this key. */
  storageKey?: string;
  labels?: { nav?: string };
  onSelect?: (index: number, value: string | undefined, item: HTMLElement) => void;
}

export interface NavInstance extends Instance {
  /** Mark a page as current, by index or value (silent: no event). */
  select(target: number | string): void;
  setStyle(style: NavStyle | NavStyleAlias): void;
  setAccent(on: boolean): void;
  /** Show or hide the divider lines. */
  setDividers(on: boolean): void;
  readonly index: number;
  readonly style: NavStyle;
  readonly items: HTMLElement[];
}

export interface NavigateDetail {
  index: number;
  value: string | undefined;
  item: HTMLElement;
  /** The click: call its preventDefault() to stop a link (single-page apps). */
  originalEvent: MouseEvent;
}

const ITEM = '.mk-nav__buttons .mk-nav__button';
const valueOf = (item: HTMLElement) => item.dataset.mkValue ?? item.getAttribute('href') ?? undefined;

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the style still changes for this page.
  }
};

/** nav entrance: the app shell is uncovered from the nav's first button. */
export function revealShell(nav: HTMLElement): RevealHandle | null {
  if (!entrances()) return null;
  const shell = nav.closest<HTMLElement>('.mk-shell') ?? nav.parentElement;
  if (!shell) return null;
  const origin = nav.querySelector<HTMLElement>('.mk-nav__button--first') ?? nav.querySelector<HTMLElement>(ITEM) ?? nav;
  return revealFrom(shell, { origin });
}

export function createNav(root: HTMLElement | null, options: NavOptions = {}): NavInstance {
  if (!root) {
    warnOnce('nav: missing root');
    return inert({ select() {}, setStyle() {}, setAccent() {}, setDividers() {}, index: -1, style: 'pills', items: [] });
  }
  const scope = createScope();
  const items = () => [...root.querySelectorAll<HTMLElement>(ITEM)];
  const known = [...NAV_STYLES, ...Object.keys(NAV_STYLE_ALIASES)];
  const fromClass = toNavStyle(known.find((name) => root.classList.contains(`mk-nav--${name}`)));
  const saved = options.storageKey ? read(options.storageKey) : null;
  let style: NavStyle = toNavStyle(options.style) ?? toNavStyle(saved) ?? fromClass ?? 'pills';

  const paint = (accent: boolean) => {
    const classes = new Set(root.classList);
    for (const name of known) classes.delete(`mk-nav--${name}`);
    classes.add('mk-nav');
    classes.add(`mk-nav--${style}`);
    if (accent) classes.add('mk-nav--accent');
    else classes.delete('mk-nav--accent');
    scope.attr(root, 'class', [...classes].join(' '));
  };
  let accent = options.accent ?? root.classList.contains('mk-nav--accent');
  paint(accent);

  const paintDividers = (on: boolean) => scope.attr(root, 'data-mk-dividers', on ? null : 'false');
  let dividers = options.dividers ?? root.getAttribute('data-mk-dividers') !== 'false';
  paintDividers(dividers);

  // A user chip collapses to its avatar in rail, dock and on phones: its name stays as a tooltip.
  for (const user of root.querySelectorAll<HTMLElement>('.mk-nav__user')) {
    if (user.hasAttribute('title')) continue;
    const name = (user.querySelector('.mk-nav__user-name') ?? user.querySelector('.mk-nav__name'))?.textContent?.replace(/\s+/g, ' ').trim();
    if (name) scope.attr(user, 'title', name);
  }

  if (root.localName !== 'nav') scope.attr(root, 'role', 'navigation');
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) scope.attr(root, 'aria-label', options.labels?.nav ?? 'Principal');

  const mark = (current: HTMLElement | undefined) => {
    for (const item of items()) scope.attr(item, 'aria-current', item === current ? 'page' : null);
  };
  const find = (target: number | string) => {
    const list = items();
    return typeof target === 'number' ? list[target] : list.find((item) => valueOf(item) === target);
  };

  scope.on(root, 'click', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>(ITEM);
    if (!item || !root.contains(item)) return;
    const index = items().indexOf(item);
    const value = valueOf(item);
    const detail: NavigateDetail = { index, value, item, originalEvent: event as MouseEvent };
    if (!root.dispatchEvent(new CustomEvent('mk:navigate', { bubbles: true, cancelable: true, detail }))) {
      event.preventDefault();
      return;
    }
    mark(item);
    options.onSelect?.(index, value, item);
  });

  let reveal: RevealHandle | null = null;
  if (options.reveal) reveal = revealShell(root);
  root.dataset.mkReady = '';

  return {
    select(target) {
      const item = find(target);
      if (!item) warnOnce(`nav: no item ${JSON.stringify(target)}`);
      else mark(item);
    },
    setStyle(next) {
      const resolved = toNavStyle(next);
      if (!resolved) {
        warnOnce(`nav: unknown style "${String(next)}" (use ${NAV_STYLES.join(', ')})`);
        return;
      }
      style = resolved;
      paint(accent);
      if (options.storageKey) write(options.storageKey, resolved);
    },
    setAccent(on) {
      accent = on;
      paint(accent);
    },
    setDividers(on) {
      dividers = on;
      paintDividers(dividers);
    },
    get index() {
      return items().findIndex((item) => item.getAttribute('aria-current') === 'page');
    },
    get style() {
      return style;
    },
    get items() {
      return items();
    },
    destroy() {
      reveal?.cancel();
      reveal = null;
      scope.dispose();
      delete root.dataset.mkReady;
    },
  };
}
