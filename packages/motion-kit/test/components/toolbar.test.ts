import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createToolbar } from '../../src/components/toolbar/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const rail = () =>
  mount(`<div class="mk-toolbar" aria-label="Herramientas">
    <button data-mk-tool="mover" aria-label="Mover">↖</button>
    <button data-mk-tool="lapiz" title="Lápiz">✎</button>
    <button data-mk-tool="relleno" aria-label="Relleno">◧</button>
    <button data-mk-tool="borrador" aria-label="Borrador" disabled>⌫</button>
  </div>`).firstElementChild as HTMLElement;

describe('toolbar', () => {
  for (const reduced of [false, true]) {
    test(`a toolbar of pressed buttons with a blob; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = rail();
      const before = root.outerHTML;
      const instance = createToolbar(root, { value: 'lapiz' });
      expect(root.getAttribute('role')).toBe('toolbar');
      expect(root.getAttribute('aria-orientation')).toBe('vertical');
      const pressed = [...root.querySelectorAll('button')].map((button) => button.getAttribute('aria-pressed'));
      expect(pressed).toEqual(['false', 'true', 'false', 'false']);
      expect(root.querySelector('[data-mk-tool="lapiz"]')!.getAttribute('tabindex')).toBe('0');
      // The title became the name, so the browser's tooltip does not cover ours.
      expect(root.querySelector('[data-mk-tool="lapiz"]')!.getAttribute('aria-label')).toBe('Lápiz');
      expect(root.querySelector('[data-mk-tool="lapiz"]')!.hasAttribute('title')).toBe(false);
      expect(root.querySelector('[data-mk-toolbar-blob]')!.getAttribute('aria-hidden')).toBe('true');
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('a click chooses, says so once, and shows the label beside the tool', () => {
    media.reduced = true;
    const root = rail();
    const onChange = vi.fn();
    const events: string[] = [];
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail.value));
    const toolbar = createToolbar(root, { onChange });
    expect(toolbar.value).toBe('mover');
    root.querySelector<HTMLButtonElement>('[data-mk-tool="relleno"]')!.click();
    expect(toolbar.value).toBe('relleno');
    expect(onChange).toHaveBeenCalledWith('relleno');
    expect(events).toEqual(['relleno']);
    const tip = root.querySelector<HTMLElement>('[data-mk-toolbar-tip]')!;
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Relleno');
    // The same tool again: no change.
    root.querySelector<HTMLButtonElement>('[data-mk-tool="relleno"]')!.click();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('arrows and Home/End move and choose, skipping disabled tools; setValue is quiet', () => {
    media.reduced = true;
    const root = rail();
    const onChange = vi.fn();
    const toolbar = createToolbar(root, { onChange });
    const first = root.querySelector<HTMLButtonElement>('[data-mk-tool="mover"]')!;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(toolbar.value).toBe('lapiz');
    expect(document.activeElement).toBe(root.querySelector('[data-mk-tool="lapiz"]'));
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(toolbar.value).toBe('relleno');
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(toolbar.value).toBe('mover');
    expect(onChange).toHaveBeenCalledTimes(3);
    toolbar.setValue('lapiz');
    expect(toolbar.value).toBe('lapiz');
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  test('horizontal', () => {
    const root = rail();
    createToolbar(root, { orientation: 'horizontal', tips: false });
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.querySelector('[data-mk-toolbar-tip]')).toBeNull();
  });
});
