import { afterEach, describe, expect, test, vi } from 'vitest';
import { media } from './setup';
import { mount } from './helpers';
import {
  anchorSurface,
  attachDragDismiss,
  clampRect,
  closeModal,
  forgetFloat,
  ghostOf,
  liquidOpen,
  morphClose,
  morphOpen,
  openModal,
  releaseShared,
  savedFloat,
  showOrigin,
} from '../src';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
});

/** Give an element a layout box (jsdom has none). */
function box(element: Element, rect: { left: number; top: number; width: number; height: number }) {
  const value = { ...rect, x: rect.left, y: rect.top, right: rect.left + rect.width, bottom: rect.top + rect.height, toJSON() {} };
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(value as DOMRect);
}

describe('surface helpers', () => {
  test('openModal / closeModal', () => {
    const dialog = mount('<dialog></dialog>').querySelector('dialog')!;
    openModal(dialog);
    expect(dialog.open).toBe(true);
    closeModal(dialog);
    expect(dialog.open).toBe(false);
    const div = mount('<div></div>').querySelector('div')!;
    openModal(div);
    expect(div.hasAttribute('open')).toBe(true);
    closeModal(div);
    expect(div.hasAttribute('open')).toBe(false);
  });

  test('ghostOf copies the look without ids, names, roles or labels', () => {
    const surface = mount(
      '<div class="mk-dialog"><h2 id="t">Hola</h2><label for="n">Nombre</label><input id="n" name="n"><div role="menu"></div></div>',
    ).firstElementChild as HTMLElement;
    expect(ghostOf(surface)).toBeNull();
    box(surface, { left: 10, top: 20, width: 300, height: 200 });
    const ghost = ghostOf(surface)!;
    expect(ghost.className).toBe('mk-dialog');
    expect(ghost.querySelector('[id], [name], [for], [role], label')).toBeNull();
    expect(ghost.style.left).toBe('10px');
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
  });

  test('ghostOf shows what was typed and chosen, not the markup defaults', () => {
    const surface = mount(
      '<div class="mk-dialog"><input value="#000000"><textarea>a</textarea><input type="checkbox"><select><option>uno</option><option>dos</option></select></div>',
    ).firstElementChild as HTMLElement;
    box(surface, { left: 0, top: 0, width: 300, height: 200 });
    surface.querySelector('input')!.value = '#3b82f6';
    surface.querySelector('textarea')!.value = 'escrito';
    surface.querySelector<HTMLInputElement>('[type="checkbox"]')!.checked = true;
    surface.querySelector('select')!.selectedIndex = 1;
    const ghost = ghostOf(surface)!;
    expect(ghost.querySelector('input')!.value).toBe('#3b82f6');
    expect(ghost.querySelector('textarea')!.value).toBe('escrito');
    expect(ghost.querySelector<HTMLInputElement>('[type="checkbox"]')!.checked).toBe(true);
    expect(ghost.querySelector('select')!.value).toBe('dos');
  });

  test.each([
    ['data-mk-placement', 'side'],
    ['data-mk-placement', 'anchor'],
    ['data-mk-drawer', 'left'],
    ['data-mk-drawer', 'right'],
    ['data-mk-drawer', 'bottom'],
    ['data-mk-variant', 'sheet'],
  ])('ghostOf preserves %s="%s" so closing keeps the surface layout', (attribute, value) => {
    const surface = mount(`<dialog class="mk-dialog" ${attribute}="${value}" id="panel" role="dialog" aria-label="Panel"></dialog>`)
      .firstElementChild as HTMLElement;
    box(surface, { left: 8, top: 8, width: 400, height: 784 });
    const ghost = ghostOf(surface)!;
    expect(ghost.getAttribute(attribute)).toBe(value);
    expect(ghost.style.width).toBe('400px');
    expect(ghost.style.height).toBe('784px');
    expect(ghost.matches('[id], [role], [aria-label], [open]')).toBe(false);
    expect(ghost.inert).toBe(true);
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
  });

  test('anchorSurface places below the opener, or clears on phones', () => {
    const surface = mount('<div></div>').firstElementChild as HTMLElement;
    box(surface, { left: 0, top: 0, width: 200, height: 100 });
    const origin = { left: 100, top: 50, right: 140, bottom: 90, width: 40, height: 40 } as DOMRect;
    anchorSurface(surface, origin, { width: 1200, height: 800 });
    expect(surface.style.top).toBe('98px');
    expect(surface.style.left).toBe('100px');
    anchorSurface(surface, origin, { width: 390, height: 800 });
    expect(surface.style.top).toBe('');
  });
});

describe('morph', () => {
  test('reduced: open returns null, close completes at once', () => {
    media.reduced = true;
    const surface = mount('<div><p>c</p></div>').firstElementChild as HTMLElement;
    expect(morphOpen(surface, null)).toBeNull();
    const done = vi.fn();
    morphClose(surface, null, done);
    expect(done).toHaveBeenCalledTimes(1);
  });

  test('without an opener it scales in from .92 and closes in place', () => {
    const surface = mount('<div><p>c</p></div>').firstElementChild as HTMLElement;
    const open = morphOpen(surface, null)!;
    expect(open.duration()).toBeCloseTo(0.35, 2);
    open.progress(1);
    const done = vi.fn();
    morphClose(surface, null, done)!.progress(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  test('from an opener: face layer, hidden compact opener, shared pieces', () => {
    const host = mount(
      '<button id="o" data-mk-shared="title">Crear</button><div id="s"><h2 data-mk-shared="title">Crear</h2><p>c</p></div>',
    );
    const origin = host.querySelector<HTMLElement>('#o')!;
    const surface = host.querySelector<HTMLElement>('#s')!;
    box(origin, { left: 40, top: 40, width: 80, height: 40 });
    box(surface, { left: 300, top: 200, width: 400, height: 300 });
    const timeline = morphOpen(surface, origin, { hideOrigin: true })!;
    expect(surface.querySelector('.mk-morph-face')).not.toBeNull();
    expect(origin.hasAttribute('data-mk-morph-origin')).toBe(true);
    expect(origin.hasAttribute('data-mk-shared-hidden')).toBe(true);
    timeline.progress(1);
    expect(surface.querySelector('.mk-morph-face')).toBeNull();
    showOrigin(origin);
    releaseShared(origin);
    expect(origin.hasAttribute('data-mk-morph-origin')).toBe(false);
    expect(origin.hasAttribute('data-mk-shared-hidden')).toBe(false);
    const done = vi.fn();
    morphClose(surface, origin, done)!.progress(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  test('liquid open lays the goo layer and settles it', () => {
    const host = mount('<button>o</button><div><p>c</p></div>');
    const origin = host.querySelector<HTMLElement>('button')!;
    const surface = host.querySelector<HTMLElement>('div')!;
    box(origin, { left: 40, top: 40, width: 80, height: 40 });
    box(surface, { left: 300, top: 200, width: 400, height: 300 });
    const settle = liquidOpen(surface, origin, [surface.querySelector('p')!]);
    expect(surface.querySelector('.mk-liquid')).not.toBeNull();
    expect(document.getElementById('mk-liquid-goo')).not.toBeNull();
    settle();
    expect(surface.querySelector('.mk-liquid')).toBeNull();
  });

  test('liquid open melts only while it leaves the opener, then draws a sharp shape', () => {
    vi.useFakeTimers();
    try {
      const host = mount('<button>o</button><div><p>c</p></div>');
      const origin = host.querySelector<HTMLElement>('button')!;
      const surface = host.querySelector<HTMLElement>('div')!;
      box(origin, { left: 40, top: 40, width: 80, height: 40 });
      box(surface, { left: 300, top: 200, width: 400, height: 300 });
      const settle = liquidOpen(surface, origin, []);
      // sRGB keeps the thresholded edge from turning dark (linearRGB darkens it).
      expect(document.querySelector('#mk-liquid-goo')!.getAttribute('color-interpolation-filters')).toBe('sRGB');
      const layer = surface.querySelector<HTMLElement>('.mk-liquid')!;
      expect(layer.style.filter).toContain('mk-liquid-goo');
      vi.advanceTimersByTime(400);
      expect(layer.style.filter).toBe('none');
      settle();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('drag to dismiss', () => {
  const pointer = (type: string, target: EventTarget, y: number, x = 100) =>
    target.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'mouse' }));

  test('far enough dismisses, a short pull springs back, controls never drag', () => {
    const surface = mount('<div><p>body</p><button>b</button></div>').firstElementChild as HTMLElement;
    const onDismiss = vi.fn();
    const detach = attachDragDismiss(surface, { onDismiss });
    const body = surface.querySelector('p')!;
    pointer('pointerdown', body, 100);
    pointer('pointermove', window, 140);
    pointer('pointerup', window, 140);
    expect(onDismiss).not.toHaveBeenCalled();
    pointer('pointerdown', body, 100);
    pointer('pointermove', window, 200);
    pointer('pointermove', window, 400);
    pointer('pointerup', window, 400);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    pointer('pointerdown', surface.querySelector('button')!, 100);
    pointer('pointermove', window, 500);
    pointer('pointerup', window, 500);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    detach();
  });

  test('canDrag false blocks the gesture', () => {
    const surface = mount('<div><p>body</p></div>').firstElementChild as HTMLElement;
    const onDismiss = vi.fn();
    const detach = attachDragDismiss(surface, { onDismiss, canDrag: () => false });
    pointer('pointerdown', surface.querySelector('p')!, 0);
    pointer('pointermove', window, 400);
    pointer('pointerup', window, 400);
    expect(onDismiss).not.toHaveBeenCalled();
    detach();
  });
});

describe('floating', () => {
  test('clampRect keeps 320 × 240 inside an 8 px margin', () => {
    expect(clampRect({ top: -50, left: 5000, width: 100, height: 100 }, { width: 1200, height: 800 })).toEqual({
      top: 8,
      left: 1200 - 320 - 8,
      width: 320,
      height: 240,
    });
  });

  test('saved positions round-trip and survive blocked storage', () => {
    localStorage.setItem('mk-float.detail', JSON.stringify({ top: 20, left: 30, width: 500, height: 400 }));
    expect(savedFloat('detail')).toMatchObject({ width: 500, height: 400 });
    forgetFloat('detail');
    expect(savedFloat('detail')).toBeNull();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(savedFloat('detail')).toBeNull();
  });
});
