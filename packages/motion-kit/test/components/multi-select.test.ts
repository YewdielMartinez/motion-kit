import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createMultiSelect } from '../../src/components/multi-select/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('multi-select', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-multi-select"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createMultiSelect(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
