import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createGlowCard } from '../../src/components/glow-card/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('glow-card', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-glow-card"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createGlowCard(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
