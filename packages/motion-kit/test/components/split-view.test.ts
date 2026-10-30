import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSplitView } from '../../src/components/split-view/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('split-view', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-split-view"><section>a</section><section>b</section></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createSplitView(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
