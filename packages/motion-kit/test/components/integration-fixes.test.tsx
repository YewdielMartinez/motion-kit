import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import * as feedEngine from '../../src/components/activity-feed/engine';
import { ActivityFeed, diffActivity } from '../../src/components/activity-feed/react';
import { LoadingButton } from '../../src/components/loading-button/react';
import { SlotText } from '../../src/react';
import { FONTS_URL, ROLES, THEMES, palettes, themeCss } from '../../src/theme';

vi.mock('../../src/components/activity-feed/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/activity-feed/engine')>();
  return { ...actual, createActivityFeed: vi.fn(actual.createActivityFeed) };
});
const factory = vi.mocked(feedEngine.createActivityFeed);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  factory.mockClear();
});
media.reduced = true;

const root = resolve(__dirname, '..', '..');
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');
/** The declarations of the first rule whose selector list contains `selector`. */
const rule = (css: string, selector: string) => {
  const found = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, selectors]) => selectors!.split(/,\s*\n/).some((part) => part.trim() === selector));
  return found?.[2] ?? '';
};

const item = (id: string, extra = {}) => ({ id, actor: 'Ana Gómez', action: 'comentó en', target: `Tarea ${id}`, time: new Date('2026-11-10T10:00:00Z'), ...extra });

describe('LoadingButton forwards its ref', () => {
  test('an object ref and a callback ref both get the <button>', () => {
    const ref = createRef<HTMLButtonElement>();
    const seen: Array<HTMLButtonElement | null> = [];
    render(
      <>
        <LoadingButton ref={ref}>Guardar</LoadingButton>
        <LoadingButton ref={(node) => void seen.push(node)}>Enviar</LoadingButton>
      </>,
    );
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    expect(ref.current?.classList.contains('mk-loading-button')).toBe(true);
    expect(seen.find(Boolean)).toBeInstanceOf(HTMLButtonElement);
  });
});

describe('ActivityFeed is controlled by items', () => {
  const ids = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-mk-af-item]')].map((li) => li.dataset.id);

  test('a new array with the same content does nothing', () => {
    const view = render(<ActivityFeed items={[item('a'), item('b')]} />);
    const entry = view.container.querySelector('[data-mk-af-item]');
    view.rerender(<ActivityFeed items={[item('a'), item('b')]} />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector('[data-mk-af-item]')).toBe(entry);
  });

  test('new entries on top and at the end come in by id without recreating the engine', () => {
    const view = render(<ActivityFeed items={[item('b'), item('c')]} />);
    const root = view.container.firstElementChild;
    view.rerender(<ActivityFeed items={[item('a'), item('b'), item('c')]} />);
    expect(ids(view.container)).toEqual(['a', 'b', 'c']);
    view.rerender(<ActivityFeed items={[item('a'), item('b'), item('c'), item('d')]} />);
    expect(ids(view.container)).toEqual(['a', 'b', 'c', 'd']);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(view.container.firstElementChild).toBe(root);
  });

  test('an edit or a removal re-renders in place', () => {
    const view = render(<ActivityFeed items={[item('a'), item('b')]} />);
    view.rerender(<ActivityFeed items={[item('a', { action: 'cerró' })]} />);
    expect(ids(view.container)).toEqual(['a']);
    expect(view.container.textContent).toContain('cerró');
    expect(factory).toHaveBeenCalledTimes(1);
  });

  test('diffActivity splits head and tail, and falls back to a replacement', () => {
    const current = [item('b'), item('c')];
    expect(diffActivity(current, [item('a'), item('b'), item('c'), item('d')])).toMatchObject({ head: [{ id: 'a' }], tail: [{ id: 'd' }] });
    expect(diffActivity(current, [item('b'), item('x'), item('c')])).toBe('replace');
    expect(diffActivity(current, [item('c'), item('b')])).toBe('replace');
    expect(diffActivity([], [item('a')])).toBe('replace');
  });
});

describe('SlotText lets the app control what is read', () => {
  test('HTML props reach the wrapper and the hidden copy follows accessibleCopy', () => {
    const view = render(<SlotText text="Hola" aria-live="polite" data-x="1" accessibleCopy="Estado: Hola" />);
    const wrapper = view.container.firstElementChild as HTMLElement;
    expect(wrapper.getAttribute('aria-live')).toBe('polite');
    expect(wrapper.dataset.x).toBe('1');
    expect(wrapper.querySelector('.mk-sr-only')?.textContent).toBe('Estado: Hola');
    view.rerender(<SlotText text="Hola" accessibleCopy={false} aria-label="Saludo" role="img" />);
    expect(wrapper.querySelector('.mk-sr-only')).toBeNull();
    expect(wrapper.getAttribute('aria-label')).toBe('Saludo');
    view.rerender(<SlotText text="Hola" />);
    expect(wrapper.querySelector('.mk-sr-only')?.textContent).toBe('Hola');
  });
});

describe('stylesheets', () => {
  const nav = read('src/components/nav/nav.css');

  test('nav rail keeps the first button icon and spaces its buttons', () => {
    expect(nav).not.toMatch(/\.mk-nav--rail \.mk-nav__button--first \.mk-nav__icon \{[^}]*display: none/);
    expect(rule(nav, '.mk-nav--rail .mk-nav__buttons')).toContain('gap: var(--mk-nav-rail-gap, 8px)');
  });

  test('nav dock centres itself with the column, not with left + translate', () => {
    const dock = rule(nav, '.mk-nav--dock');
    expect(dock).toContain('align-self: center');
    expect(dock).not.toMatch(/left:\s*50%/);
    expect(dock).not.toContain('transform');
  });

  test('a ligature icon in the nav icon box is a block', () => {
    expect(rule(nav, '.mk-nav__icon > .mk-icon')).toContain('display: block');
  });

  test('segmented buttons are flex rows so an icon and its label share a centre line', () => {
    const css = read('src/css/controls/segmented.css');
    const button = rule(css, '.mk-segmented > :is(button, a, [data-mk-tab])');
    expect(button).toContain('display: inline-flex');
    expect(button).toContain('align-items: center');
    expect(button).toContain('gap: 8px');
    expect(rule(css, '.mk-segmented > :is(button, a, [data-mk-tab]) > .mk-icon')).toContain('display: block');
  });

  test('fade-content stays visible without JavaScript: it hides only under .mk-js, never with .mk-failed or reduced motion', () => {
    const css = read('src/components/fade-content/fade-content.css');
    const hidden = css.match(/@media \(prefers-reduced-motion: no-preference\) \{\s*([^{]+)\{\s*opacity: 0;/);
    expect(hidden).not.toBeNull();
    expect(hidden![1]).toMatch(/^\.mk-js:not\(\.mk-failed\) /);
    expect(hidden![1]).toContain(':not([data-mk-ready])');
    // Nothing outside that media block hides it.
    expect(css.replace(/@media[\s\S]*$/, '')).not.toMatch(/opacity:\s*0/);
  });
});

describe('packaging', () => {
  const manifest = JSON.parse(read('package.json'));
  const registry = JSON.parse(read('registry.json')) as { entries: Record<string, { kind: string; files: string[] }> };
  const recipes = Object.entries(registry.entries).filter(([, entry]) => entry.kind === 'recipe' && entry.files.some((file) => file.endsWith('.css')));

  test('exports accept the .css extension next to the bare names', () => {
    expect(manifest.exports['./css/*']).toEqual({ types: './css.d.ts', default: './dist/css/*.css' });
    expect(manifest.exports['./css/*.css']).toEqual({ types: './css.d.ts', default: './dist/css/*.css' });
  });

  test('the build script emits one stylesheet per recipe with CSS, plain and layered', () => {
    const script = read('scripts/build-css.mjs');
    expect(script).toContain("out(`css/recipes/${name}.css`");
    expect(recipes.length).toBeGreaterThan(30);
    expect(recipes.map(([name]) => name)).toContain('slot-text');
  });

  const built = existsSync(resolve(root, 'dist', 'css', 'recipes', 'slot-text.css'));
  test.skipIf(!built)('dist has css/recipes/<name>.css and its layered twin for every recipe with CSS', () => {
    for (const [name, entry] of recipes) {
      const plain = resolve(root, 'dist', 'css', 'recipes', `${name}.css`);
      const twin = resolve(root, 'dist', 'css', 'layered', 'recipes', `${name}.css`);
      expect(existsSync(plain), name).toBe(true);
      expect(existsSync(twin), `${name} layered`).toBe(true);
      const sheet = entry.files.find((file) => file.endsWith('.css'))!;
      expect(readFileSync(plain, 'utf8')).toContain(readFileSync(resolve(root, 'src', sheet), 'utf8').trim());
    }
  });
});

describe('palettes', () => {
  test('every theme exports light and dark with the 37 roles, equal to its stylesheet', () => {
    expect(Object.keys(palettes).sort()).toEqual(THEMES.map((theme) => theme.id).sort());
    for (const theme of THEMES) {
      const { light, dark } = palettes[theme.id];
      expect(Object.keys(light).sort()).toEqual([...ROLES].sort());
      expect(Object.keys(dark).sort()).toEqual([...ROLES].sort());
      // The data and the generated stylesheet are the same palettes.
      expect(read(`src/css/themes/${theme.id}.css`).endsWith(themeCss(theme.id, { light, dark }))).toBe(true);
    }
  });
});

describe('fonts', () => {
  test('FONTS_URL is the stylesheet css/fonts imports', () => {
    expect(read('src/css/fonts.css')).toContain(`@import url('${FONTS_URL}')`);
  });
});
