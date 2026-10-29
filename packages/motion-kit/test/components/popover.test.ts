import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createPopover } from '../../src/components/popover/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('popover', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-popover"><button data-mk-popover-trigger>Abrir</button><div data-mk-popover-content><p>Hola</p></div></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createPopover(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
