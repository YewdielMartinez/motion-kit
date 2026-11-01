import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createPillButton } from '../../src/components/pill-button/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('pill button', () => {
  for (const reduced of [false, true]) {
    test(`builds the label, the arrow and the fill; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<button class="mk-pill-button" type="button">Haz una <b>pregunta</b></button>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createPillButton(root);
      expect(root.getAttribute('data-mk-pill')).toBe('');
      expect(root.querySelector('[data-mk-pill-label]')!.innerHTML).toBe('Haz una <b>pregunta</b>');
      expect(root.querySelector('[data-mk-pill-icon] svg')).not.toBeNull();
      expect(root.querySelector('[data-mk-pill-fill]')!.getAttribute('aria-hidden')).toBe('true');
      // The accessible name is still the label.
      expect(root.textContent!.trim()).toBe('Haz una pregunta');
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('keeps an authored label and icon, works from a wrapper, and expand starts as the circle', () => {
    const host = mount('<mk-pill-button><a href="/ayuda"><span data-mk-pill-label>Ayuda</span><span data-mk-pill-icon>?</span></a></mk-pill-button>').firstElementChild as HTMLElement;
    const link = host.querySelector('a')!;
    const instance = createPillButton(host, { expand: true });
    expect(link.getAttribute('data-mk-pill')).toBe('expand');
    expect(link.querySelectorAll('[data-mk-pill-icon]')).toHaveLength(1);
    expect(link.querySelector('[data-mk-pill-icon]')!.textContent).toBe('?');
    instance.destroy();
    expect(link.hasAttribute('data-mk-pill')).toBe(false);
    expect(link.querySelector('[data-mk-pill-fill]')).toBeNull();
  });

  test('a tap shows the gathered state for a moment', () => {
    const root = mount('<button>Enviar</button>').firstElementChild as HTMLElement;
    createPillButton(root);
    root.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
    expect(root.hasAttribute('data-mk-active')).toBe(true);
  });
});
