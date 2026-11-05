import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createBlobNav } from '../../src/components/blob-nav/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('blob-nav', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-blob-nav"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createBlobNav(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
