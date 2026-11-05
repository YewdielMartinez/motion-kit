import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createBranchNav } from '../../src/components/branch-nav/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('branch-nav', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-branch-nav"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createBranchNav(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
