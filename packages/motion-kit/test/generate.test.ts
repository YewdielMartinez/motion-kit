import { describe, expect, test } from 'vitest';
import { ROLES } from '../src/theme';
import { applyTheme, generateTheme, themeCss } from '../src/theme/generate';

describe('generateTheme', () => {
  test('produces the 37 roles as hex for light and dark', () => {
    const { light, dark } = generateTheme('#00e563');
    for (const palette of [light, dark]) {
      expect(Object.keys(palette).sort()).toEqual([...ROLES].sort());
      for (const value of Object.values(palette)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(dark.background).not.toBe(light.background);
  });

  test('rejects anything but a hex colour', () => {
    expect(() => generateTheme('green')).toThrow(/#rrggbb/);
  });

  test('themeCss and applyTheme', () => {
    expect(themeCss('marca', generateTheme('#3366ff'))).toContain('[data-mk-theme="marca"] {');
    const state = applyTheme('#ff0000', { id: 'rojo' });
    expect(document.querySelector('style[data-mk-theme-style="rojo"]')?.textContent).toContain('--md-sys-color-primary:');
    expect(state.id).toBe('rojo');
    expect(document.documentElement.dataset.mkTheme).toBe('rojo');
  });
});
