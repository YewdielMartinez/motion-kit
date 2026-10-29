import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createFilterBuilder } from '../../src/components/filter-builder/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('filter-builder', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-filter-builder"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createFilterBuilder(root, { fields: [{ key: 'nombre', label: 'Nombre' }] });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
