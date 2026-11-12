import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createPopover } from '../../src/components/popover/engine';
import { anchorSurface } from '../../src/motion/anchor';

const originalObserver = globalThis.ResizeObserver;

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
  globalThis.ResizeObserver = originalObserver;
});

function box(element: Element, rect: { left: number; top: number; width: number; height: number }) {
  const value = { ...rect, x: rect.left, y: rect.top, right: rect.left + rect.width, bottom: rect.top + rect.height, toJSON() {} };
  const spy = vi.spyOn(element, 'getBoundingClientRect');
  spy.mockReturnValue(value as DOMRect);
  return spy;
}

/** A 1024 × 768 page (jsdom's window). */
const view = { width: 1024, height: 768 };

function setup(markup = '<div class="mk-popover"><button data-mk-popover-trigger>Abrir</button><div data-mk-popover-content><p>Hola</p></div></div>') {
  media.reduced = true;
  const root = mount(markup).firstElementChild as HTMLElement;
  return { root, trigger: root.querySelector<HTMLElement>('[data-mk-popover-trigger]')! };
}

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

  test('default: under the trigger, flush with its left edge (as before)', () => {
    const { root, trigger } = setup();
    box(trigger, { left: 100, top: 50, width: 80, height: 40 });
    const instance = createPopover(root);
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    instance.open();
    expect(instance.panel!.style.top).toBe('98px');
    expect(instance.panel!.style.left).toBe('100px');
    expect(instance.panel!.getAttribute('data-mk-side')).toBe('bottom');
    instance.destroy();
  });

  test('flips above when there is no room below', () => {
    const { root, trigger } = setup();
    box(trigger, { left: 100, top: 700, width: 80, height: 40 });
    const instance = createPopover(root);
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    instance.open();
    expect(instance.panel!.getAttribute('data-mk-side')).toBe('top');
    expect(instance.panel!.style.top).toBe(`${700 - 8 - 150}px`);
    instance.destroy();
  });

  test('placement top-end: above, flush with the right edge; flips below when the top has no room', () => {
    const { root, trigger } = setup();
    const triggerBox = box(trigger, { left: 400, top: 300, width: 80, height: 40 });
    const instance = createPopover(root, { placement: 'top-end' });
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    instance.open();
    expect(instance.panel!.style.top).toBe(`${300 - 8 - 150}px`);
    expect(instance.panel!.style.left).toBe(`${480 - 200}px`);
    instance.close();
    triggerBox.mockReturnValue({ left: 400, top: 20, width: 80, height: 40, right: 480, bottom: 60, x: 400, y: 20, toJSON() {} } as DOMRect);
    instance.open();
    expect(instance.panel!.getAttribute('data-mk-side')).toBe('bottom');
    expect(instance.panel!.style.top).toBe('68px');
    instance.destroy();
  });

  test('shifts to stay 8 px inside the viewport', () => {
    const { root, trigger } = setup();
    box(trigger, { left: 950, top: 100, width: 60, height: 40 });
    const instance = createPopover(root);
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    instance.open();
    expect(instance.panel!.style.left).toBe(`${1024 - 8 - 200}px`);
    instance.destroy();
  });

  test('shifts to stay inside a clipping ancestor', () => {
    const { root, trigger } = setup('<div class="clip" style="overflow: hidden"><div class="mk-popover"><button data-mk-popover-trigger>Abrir</button><div data-mk-popover-content><p>Hola</p></div></div></div>');
    const popover = root.querySelector<HTMLElement>('.mk-popover')!;
    box(root, { left: 200, top: 0, width: 400, height: 700 });
    box(trigger, { left: 500, top: 100, width: 60, height: 40 });
    const instance = createPopover(popover);
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    instance.open();
    // The clip ends at 600: 600 − 8 − 200.
    expect(instance.panel!.style.left).toBe('392px');
    instance.destroy();
  });

  test('placed again when its content resizes (ResizeObserver)', () => {
    const callbacks: ResizeObserverCallback[] = [];
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    const { root, trigger } = setup();
    box(trigger, { left: 100, top: 500, width: 80, height: 40 });
    const instance = createPopover(root);
    const panelBox = box(instance.panel!, { left: 0, top: 0, width: 200, height: 60 });
    instance.open();
    expect(instance.panel!.getAttribute('data-mk-side')).toBe('bottom');
    expect(callbacks.length).toBeGreaterThan(0);
    // The suggestions arrive: 300 px no longer fit under it.
    panelBox.mockReturnValue({ left: 0, top: 0, width: 200, height: 300, right: 200, bottom: 300, x: 0, y: 0, toJSON() {} } as DOMRect);
    for (const callback of callbacks) callback([], {} as ResizeObserver);
    expect(instance.panel!.getAttribute('data-mk-side')).toBe('top');
    expect(instance.panel!.style.top).toBe(`${500 - 8 - 300}px`);
    instance.destroy();
  });

  test('placed again on scroll while open', () => {
    const { root, trigger } = setup();
    const triggerBox = box(trigger, { left: 100, top: 100, width: 80, height: 40 });
    const instance = createPopover(root);
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    instance.open();
    expect(instance.panel!.style.top).toBe('148px');
    triggerBox.mockReturnValue({ left: 100, top: 60, width: 80, height: 40, right: 180, bottom: 100, x: 100, y: 60, toJSON() {} } as DOMRect);
    document.dispatchEvent(new Event('scroll'));
    expect(instance.panel!.style.top).toBe('108px');
    instance.destroy();
  });

  test('modal: false keeps the focus in a field trigger, closes with Escape and a press outside', () => {
    const { root } = setup('<div class="mk-popover"><input data-mk-popover-trigger aria-label="Mensaje"><div data-mk-popover-content><button>Ana</button></div></div>');
    const input = root.querySelector('input')!;
    const outside = mount('<button id="fuera">Fuera</button>').firstElementChild as HTMLElement;
    box(input, { left: 100, top: 100, width: 300, height: 40 });
    const instance = createPopover(root, { modal: false });
    box(instance.panel!, { left: 0, top: 0, width: 200, height: 150 });
    input.focus();
    input.click();
    expect(instance.isOpen).toBe(false);
    instance.open();
    expect(instance.isOpen).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(instance.panel!.hasAttribute('data-modal')).toBe(false);
    expect(instance.panel!.getAttribute('popover')).toBe('manual');
    expect(instance.panel!.style.top).toBe('148px');
    // Typing and pressing inside the field leave it open.
    input.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    expect(instance.isOpen).toBe(true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(instance.isOpen).toBe(false);
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(instance.panel!.hasAttribute('popover')).toBe(false);
    instance.open();
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(instance.isOpen).toBe(false);
    expect(document.activeElement).toBe(input);
    instance.destroy();
  });

  test('modal (default) still moves the focus in and back', () => {
    const { root, trigger } = setup('<div class="mk-popover"><button data-mk-popover-trigger>Abrir</button><div data-mk-popover-content><input aria-label="Campo"></div></div>');
    const instance = createPopover(root);
    trigger.focus();
    trigger.click();
    expect(document.activeElement).toBe(root.querySelector('input'));
    expect(instance.panel!.hasAttribute('data-modal')).toBe(true);
    instance.close();
    expect(document.activeElement).toBe(trigger);
    instance.destroy();
  });
});

describe('anchorSurface', () => {
  test('uses the viewport without the scrollbar', () => {
    const surface = mount('<div></div>').firstElementChild as HTMLElement;
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1007);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(768);
    box(surface, { left: 0, top: 0, width: 240, height: 100 });
    const origin = { left: 980, top: 50, right: 1000, bottom: 90, width: 20, height: 40 } as DOMRect;
    anchorSurface(surface, origin);
    expect(surface.style.left).toBe(`${1007 - 8 - 240}px`);
  });

  test('beside the opener when neither above nor below fits', () => {
    const surface = mount('<div></div>').firstElementChild as HTMLElement;
    box(surface, { left: 0, top: 0, width: 200, height: 600 });
    const origin = { left: 100, top: 300, right: 180, bottom: 340, width: 80, height: 40 } as DOMRect;
    expect(anchorSurface(surface, origin, view)?.side).toBe('right');
    expect(surface.style.left).toBe('188px');
  });
});
