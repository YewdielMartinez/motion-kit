import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createTreeView } from '../../src/components/tree-view/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('tree-view', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-tree-view"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createTreeView(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
