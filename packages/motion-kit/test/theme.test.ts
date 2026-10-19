import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  ROLES,
  THEMES,
  THEME_EVENT,
  MK_THEME_HEAD_SCRIPT,
  getTheme,
  initTheme,
  setMode,
  setTheme,
  themeCss,
  type Palette,
} from '../src/theme';

const css = (file: string) => readFileSync(join(resolve(__dirname, '..', 'src', 'css'), file), 'utf8');

/** Role values of the first block whose selector list starts with `selector`. */
function blockValues(source: string, selector: string): Record<string, string> {
  const start = source.indexOf(`${selector} {`) >= 0 ? source.indexOf(`${selector} {`) : source.indexOf(`${selector},`);
  if (start < 0) return {};
  const body = source.slice(source.indexOf('{', start) + 1, source.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--md-sys-color-([\w-]+):\s*([^;]+);/g)].map(([, role, value]) => [role, value]));
}

describe('theme stylesheets', () => {
  test('19 presets, 10 visible like Stepbro, OLED dark-only', () => {
    expect(THEMES).toHaveLength(19);
    expect(THEMES.filter((theme) => !theme.hidden)).toHaveLength(10);
    expect(THEMES.find((theme) => theme.id === 'oled')?.modes).toEqual(['dark']);
  });

  test.each(THEMES.map((theme) => theme.id))('%s defines the 37 roles as hex in light and dark', (id) => {
    const source = css(`themes/${id}.css`);
    for (const selector of [`[data-mk-theme="${id}"]`, `[data-mk-theme="${id}"][data-mk-mode="dark"]`]) {
      const values = blockValues(source, selector);
      expect(Object.keys(values).sort()).toEqual([...ROLES].sort());
      for (const value of Object.values(values)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  test('themeCss() reproduces the generated files exactly', () => {
    const source = css('themes/neogreen.css');
    const light = blockValues(source, '[data-mk-theme="neogreen"]') as Palette;
    const dark = blockValues(source, '[data-mk-theme="neogreen"][data-mk-mode="dark"]') as Palette;
    expect(source.endsWith(themeCss('neogreen', { light, dark }))).toBe(true);
  });

  test('tokens define the semantic layer and unitless weights', () => {
    const tokens = css('tokens.css');
    for (const name of ['bg', 'surface', 'surface-1', 'surface-5', 'text', 'muted', 'accent', 'on-accent', 'accent-soft', 'outline-soft', 'error-soft', 'scrim', 'shadow-color']) {
      expect(tokens).toContain(`--mk-${name}:`);
    }
    const weights = [...tokens.matchAll(/--md-sys-typescale-[\w-]+-weight:\s*([^;]+);/g)].map(([, value]) => value);
    expect(weights).toHaveLength(15);
    for (const weight of weights) expect(weight).toMatch(/^\d+$/);
  });
});

describe('theme runtime', () => {
  const root = document.documentElement;
  beforeEach(() => {
    localStorage.clear();
    root.removeAttribute('data-mk-theme');
    root.removeAttribute('data-mk-mode');
  });
  afterEach(() => vi.restoreAllMocks());

  test('initTheme applies the default with system mode', () => {
    const state = initTheme();
    expect(root.dataset.mkTheme).toBe('neogreen');
    expect(root.dataset.mkMode).toBe('system');
    expect(state.resolved).toBe('light');
  });

  test('setTheme writes, remembers and announces the theme', () => {
    initTheme();
    const listener = vi.fn();
    document.addEventListener(THEME_EVENT, listener);
    setTheme('pink');
    document.removeEventListener(THEME_EVENT, listener);
    expect(root.dataset.mkTheme).toBe('pink');
    expect(JSON.parse(localStorage.getItem('mk-theme')!)).toEqual({ id: 'pink', mode: 'system' });
    expect((listener.mock.calls[0]![0] as CustomEvent).detail.id).toBe('pink');
  });

  test('setMode switches and resolves the mode; unknown themes are ignored', () => {
    initTheme();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    setMode('dark');
    expect(getTheme()).toEqual({ id: 'neogreen', mode: 'dark', resolved: 'dark' });
    setTheme('nope');
    expect(root.dataset.mkTheme).toBe('neogreen');
  });

  test('the head script applies the stored choice before the app starts', () => {
    localStorage.setItem('mk-theme', JSON.stringify({ id: 'brown', mode: 'light' }));
    new Function(MK_THEME_HEAD_SCRIPT)();
    expect(root.dataset.mkTheme).toBe('brown');
    expect(root.dataset.mkMode).toBe('light');
    expect(initTheme().id).toBe('brown');
  });

  test('blocked storage does not break it', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => {
      initTheme();
      setTheme('red');
    }).not.toThrow();
    expect(root.dataset.mkTheme).toBe('red');
  });
});
