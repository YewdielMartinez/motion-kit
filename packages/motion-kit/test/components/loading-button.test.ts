import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createLoadingButton } from '../../src/components/loading-button/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('loading-button', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-loading-button"><button>Guardar</button></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createLoadingButton(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
