import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSelect } from '../../src/components/select/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('select', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-select"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createSelect(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('a long list scrolls in its own list under the kit bar, which stays out of assistive tech', () => {
    const root = mount('<div class="mk-select"></div>').firstElementChild as HTMLElement;
    const options = Array.from({ length: 30 }, (_, i) => ({ value: `v${i}`, label: `Opción ${i}` }));
    const instance = createSelect(root, { options });
    const dialog = root.querySelector<HTMLElement>('[data-mk-select-menu]')!;
    const list = dialog.querySelector<HTMLElement>('[data-mk-select-list]')!;
    expect(list.parentElement).toBe(dialog);
    expect(list.querySelectorAll('[data-mk-item]')).toHaveLength(30);
    expect(list.hasAttribute('data-mk-scroll-viewport')).toBe(true);
    // The items keep the focus: the list is not a tab stop.
    expect(list.hasAttribute('tabindex')).toBe(false);
    const rail = dialog.querySelector<HTMLElement>('[data-mk-scroll-rail]')!;
    expect(rail.getAttribute('aria-hidden')).toBe('true');
    expect(dialog.querySelector('[data-mk-axis="x"]')).toBeNull();
    instance.setOptions(options.slice(0, 3));
    expect(list.querySelectorAll('[data-mk-item]')).toHaveLength(3);
    instance.destroy();
    expect(root.querySelector('[data-mk-select-menu]')).toBeNull();
  });
});
