import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createThemePicker } from '../../src';
import { defineElements } from '../../src/elements';
import { initTheme, setTheme } from '../../src/theme';

beforeEach(() => {
  localStorage.clear();
  initTheme({ default: 'neogreen' });
});
afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const pressed = (root: Element) =>
  [...root.querySelectorAll<HTMLElement>('[aria-pressed="true"]')].map((swatch) => swatch.dataset.mkSwatch);

describe('theme-picker engine', () => {
  test('generates the 10 visible themes, or all 19 with showHidden', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const picker = createThemePicker(root);
    expect(root.querySelectorAll('[data-mk-swatch]')).toHaveLength(10);
    expect(pressed(root)).toEqual(['neogreen']);
    picker.destroy();
    const all = createThemePicker(root, { showHidden: true });
    expect(root.querySelectorAll('[data-mk-swatch]')).toHaveLength(19);
    all.destroy();
  });

  test('a click applies the theme; external changes stay in sync', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const picker = createThemePicker(root);
    root.querySelector<HTMLElement>('[data-mk-swatch="pink"]')!.click();
    expect(document.documentElement.dataset.mkTheme).toBe('pink');
    expect(pressed(root)).toEqual(['pink']);
    setTheme('blue');
    expect(pressed(root)).toEqual(['blue']);
    picker.destroy();
  });

  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const empty = mount('<div class="mk-theme-picker"></div>').firstElementChild as HTMLElement;
      createThemePicker(empty).destroy();
      expect(empty.outerHTML).toBe('<div class="mk-theme-picker"></div>');

      const own = '<div><button data-mk-swatch="red" style="--mk-swatch: red;"></button></div>';
      const root = mount(own).firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const picker = createThemePicker(root);
      expect(root.querySelectorAll('[data-mk-swatch]')).toHaveLength(1);
      picker.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});

describe('<mk-theme-picker>', () => {
  test('reads its attributes and cleans up when removed', () => {
    defineElements(['mk-theme-picker']);
    defineElements();
    const host = mount('<mk-theme-picker show-hidden></mk-theme-picker>');
    const element = host.firstElementChild as HTMLElement;
    expect(element.querySelectorAll('[data-mk-swatch]')).toHaveLength(19);
    element.setAttribute('themes', 'oled,gray');
    expect([...element.querySelectorAll<HTMLElement>('[data-mk-swatch]')].map((s) => s.dataset.mkSwatch)).toEqual(['oled', 'gray']);
    element.remove();
    expect(element.children).toHaveLength(0);
  });
});

describe('theme-picker entrance', () => {
  test('the balls pop in on their own, not inside a menu or dialog panel; animateIn decides either way', async () => {
    const { gsap } = await import('../../src');
    const host = mount('<div id="free"></div><dialog><div id="inside"></div></dialog>');
    const animated = (root: HTMLElement) => gsap.getTweensOf(root.querySelectorAll('[data-mk-swatch]')).length > 0;
    const free = createThemePicker(host.querySelector<HTMLElement>('#free'));
    const inside = createThemePicker(host.querySelector<HTMLElement>('#inside'));
    expect(animated(host.querySelector<HTMLElement>('#free')!)).toBe(true);
    expect(animated(host.querySelector<HTMLElement>('#inside')!)).toBe(false);
    free.destroy();
    inside.destroy();
    const forced = createThemePicker(host.querySelector<HTMLElement>('#inside'), { animateIn: true });
    expect(animated(host.querySelector<HTMLElement>('#inside')!)).toBe(true);
    forced.destroy();
  });
});
