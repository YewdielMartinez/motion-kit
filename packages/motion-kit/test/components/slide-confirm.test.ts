import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSlideConfirm } from '../../src/components/slide-confirm/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('slide-confirm', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-slide-confirm"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createSlideConfirm(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
