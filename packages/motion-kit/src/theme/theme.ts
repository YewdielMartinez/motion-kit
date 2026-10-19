import { DEFAULT_THEME, THEMES, type ThemeId } from './presets';
import { warnOnce } from '../core/types';

/*
 * Theme and mode on <html data-mk-theme="neogreen" data-mk-mode="system|light|dark">,
 * remembered in localStorage (Stepbro stores the palette per app and follows the
 * system for light/dark unless told otherwise). Nothing runs at import time.
 */

export type ThemeMode = 'light' | 'dark' | 'system';
export interface ThemeState {
  id: string;
  mode: ThemeMode;
  /** The mode actually shown (system resolved through prefers-color-scheme). */
  resolved: 'light' | 'dark';
}

export interface InitThemeOptions {
  /** Theme when nothing is stored or set on the root. Default: neogreen. */
  default?: ThemeId | (string & {});
  mode?: ThemeMode;
  storageKey?: string;
  root?: HTMLElement;
}

export const THEME_EVENT = 'mk:theme';
const MODES: ThemeMode[] = ['light', 'dark', 'system'];
const known = new Set<string>(THEMES.map((theme) => theme.id));
const settings = { storageKey: 'mk-theme', root: null as HTMLElement | null };
let watching = false;

/** Accept an extra theme id in setTheme (generated or project themes). */
export function registerTheme(id: string) {
  known.add(id);
}

const rootOf = () => settings.root ?? document.documentElement;
const systemDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

function read(): Partial<Pick<ThemeState, 'id' | 'mode'>> | null {
  try {
    const raw = localStorage.getItem(settings.storageKey);
    return raw ? (JSON.parse(raw) as Partial<ThemeState>) : null;
  } catch {
    return null;
  }
}

function write(state: Pick<ThemeState, 'id' | 'mode'>) {
  try {
    localStorage.setItem(settings.storageKey, JSON.stringify({ id: state.id, mode: state.mode }));
  } catch {
    // Private mode or blocked storage: the choice simply isn't remembered.
  }
}

export function getTheme(): ThemeState {
  const root = rootOf();
  const id = root.getAttribute('data-mk-theme') ?? DEFAULT_THEME;
  const attr = root.getAttribute('data-mk-mode') as ThemeMode | null;
  const mode = attr && MODES.includes(attr) ? attr : 'system';
  return { id, mode, resolved: mode === 'system' ? (systemDark() ? 'dark' : 'light') : mode };
}

function apply(id: string, mode: ThemeMode, persist: boolean) {
  const root = rootOf();
  root.setAttribute('data-mk-theme', id);
  root.setAttribute('data-mk-mode', mode);
  if (persist) write({ id, mode });
  const state = getTheme();
  document.dispatchEvent(new CustomEvent<ThemeState>(THEME_EVENT, { detail: state }));
  return state;
}

/** Apply the stored (or default) theme and mode. Call once on startup. */
export function initTheme(options: InitThemeOptions = {}): ThemeState {
  if (options.storageKey) settings.storageKey = options.storageKey;
  if (options.root) settings.root = options.root;
  const root = rootOf();
  const stored = read();
  const id = stored?.id ?? root.getAttribute('data-mk-theme') ?? options.default ?? DEFAULT_THEME;
  const storedMode = stored?.mode && MODES.includes(stored.mode) ? stored.mode : null;
  const mode = storedMode ?? (root.getAttribute('data-mk-mode') as ThemeMode | null) ?? options.mode ?? 'system';
  if (!watching && typeof matchMedia === 'function') {
    watching = true;
    // In system mode the resolved scheme follows the OS; tell listeners when it flips.
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
      if (getTheme().mode === 'system') document.dispatchEvent(new CustomEvent<ThemeState>(THEME_EVENT, { detail: getTheme() }));
    });
  }
  return apply(id, MODES.includes(mode) ? mode : 'system', false);
}

export function setTheme(id: ThemeId | (string & {})): ThemeState {
  if (!known.has(id)) {
    warnOnce(`setTheme: unknown theme "${id}" (register it with registerTheme or applyTheme)`);
    return getTheme();
  }
  return apply(id, getTheme().mode, true);
}

export function setMode(mode: ThemeMode): ThemeState {
  if (!MODES.includes(mode)) {
    warnOnce(`setMode: unknown mode "${mode}"`);
    return getTheme();
  }
  return apply(getTheme().id, mode, true);
}

/** Inline script for <head>: applies the stored choice before the first paint (no flash). */
export function themeHeadScript({ storageKey = 'mk-theme', default: fallback = DEFAULT_THEME, mode = 'system' }: Omit<InitThemeOptions, 'root'> = {}) {
  return (
    `(function(){var r=document.documentElement,s=null;try{s=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||'null')}catch(e){}` +
    `r.setAttribute('data-mk-theme',(s&&s.id)||r.getAttribute('data-mk-theme')||${JSON.stringify(fallback)});` +
    `r.setAttribute('data-mk-mode',(s&&s.mode)||r.getAttribute('data-mk-mode')||${JSON.stringify(mode)})})();`
  );
}

export const MK_THEME_HEAD_SCRIPT = themeHeadScript();
