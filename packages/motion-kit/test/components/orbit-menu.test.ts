import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanLoose, mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createOrbitMenu } from '../../src/components/orbit-menu/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const menu = () =>
  mount(`<div class="mk-orbit-menu">
    <button data-mk-orbit-toggle aria-label="Acciones"></button>
    <button data-mk-orbit-item data-mk-value="nuevo" aria-label="Nuevo">+</button>
    <button data-mk-orbit-item data-mk-value="vista" aria-label="Vista">▦</button>
    <button data-mk-orbit-item data-mk-value="bajar" aria-label="Descargar">↓</button>
    <button data-mk-orbit-item data-mk-value="ajustes" aria-label="Ajustes">⚙</button>
  </div>`).firstElementChild as HTMLElement;
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};
const at = (item: Element) => [Math.round(Number(gsap.getProperty(item, 'x'))), Math.round(Number(gsap.getProperty(item, 'y')))];

describe('orbit menu', () => {
  for (const reduced of [false, true]) {
    test(`closed options are inert; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = menu();
      const before = root.outerHTML;
      const instance = createOrbitMenu(root);
      const toggle = root.querySelector('[data-mk-orbit-toggle]')!;
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(toggle.querySelector('[data-mk-orbit-burger]')).not.toBeNull();
      expect([...root.querySelectorAll('[data-mk-orbit-item]')].every((item) => item.hasAttribute('inert'))).toBe(true);
      instance.open();
      finish();
      instance.destroy();
      instance.destroy();
      expect(cleanLoose(root.outerHTML)).toBe(cleanLoose(before));
    });
  }

  test('four options make a cross: up, right, down, left', () => {
    media.reduced = true;
    const root = menu();
    const instance = createOrbitMenu(root, { radius: 100 });
    instance.open();
    const items = [...root.querySelectorAll('[data-mk-orbit-item]')];
    expect(items.map(at)).toEqual([
      [0, -100],
      [100, 0],
      [0, 100],
      [-100, 0],
    ]);
    expect(root.dataset.mkState).toBe('open');
    expect(items.some((item) => item.hasAttribute('inert'))).toBe(false);
  });

  test('with motion the options swirl out and land on their places', () => {
    const root = menu();
    const instance = createOrbitMenu(root, { radius: 80 });
    instance.open();
    finish();
    expect(at(root.querySelectorAll('[data-mk-orbit-item]')[1]!)).toEqual([80, 0]);
    instance.close();
    finish();
    expect(at(root.querySelectorAll('[data-mk-orbit-item]')[1]!)).toEqual([0, 0]);
  });

  test('choosing an option says which and closes, focus back on the button', () => {
    media.reduced = true;
    const root = menu();
    const onSelect = vi.fn();
    const onToggle = vi.fn();
    const instance = createOrbitMenu(root, { onSelect, onToggle });
    const toggle = root.querySelector<HTMLButtonElement>('[data-mk-orbit-toggle]')!;
    toggle.click();
    expect(instance.isOpen).toBe(true);
    root.querySelector<HTMLButtonElement>('[data-mk-value="vista"]')!.click();
    expect(onSelect).toHaveBeenCalledWith('vista');
    expect(instance.isOpen).toBe(false);
    expect(onToggle.mock.calls).toEqual([[true], [false]]);
    expect(document.activeElement).toBe(toggle);
  });

  test('arrows pick the option on that side; Escape and a click outside close', () => {
    media.reduced = true;
    const root = menu();
    const instance = createOrbitMenu(root);
    const toggle = root.querySelector<HTMLButtonElement>('[data-mk-orbit-toggle]')!;
    toggle.focus();
    toggle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(instance.isOpen).toBe(true);
    expect(document.activeElement).toBe(root.querySelector('[data-mk-value="bajar"]'));
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(root.querySelector('[data-mk-value="ajustes"]'));
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(instance.isOpen).toBe(false);
    expect(document.activeElement).toBe(toggle);
    instance.open();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(instance.isOpen).toBe(false);
  });
});
