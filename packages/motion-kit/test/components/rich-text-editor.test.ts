import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createRichTextEditor } from '../../src/components/rich-text-editor/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('rich-text-editor', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-rich-text-editor"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createRichTextEditor(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
