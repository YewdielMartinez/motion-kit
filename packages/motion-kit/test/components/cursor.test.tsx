import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createCursor } from '../../src';
import { defineElements, type MkCursorElement } from '../../src/elements';
import { Cursor } from '../../src/react';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
});

const point = (type: string, target: EventTarget, x = 0, y = 0) =>
  target.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }));

describe('cursor chip (Dousan)', () => {
  const markup = `<div id="c"></div>
    <a href="#p" data-mk-cursor="View project" data-mk-cursor-shape="circle">Proyecto</a>
    <button data-mk-cursor="Copiar" data-mk-cursor-icon="content_copy">Copiar</button>
    <p>Nada</p>`;

  test('shows a glass chip with the label over [data-mk-cursor] and springs after the pointer', () => {
    const host = mount(markup);
    const layer = host.querySelector<HTMLElement>('#c')!;
    const cursor = createCursor(layer);
    expect(layer.className).toBe('mk-cursor mk-cursor--chip');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    const chip = layer.querySelector('.mk-cursor__chip')!;
    expect(chip.classList.contains('mk-glass')).toBe(true);
    point('pointermove', window, 300, 200);
    point('pointerover', host.querySelector('a')!);
    expect(cursor.visible).toBe(true);
    expect(cursor.label).toBe('View project');
    expect(chip.classList.contains('mk-cursor__chip--circle')).toBe(true);
    expect(layer.querySelector('.mk-cursor__label')!.textContent).toBe('View project');
    point('pointerover', host.querySelector('button')!);
    expect(chip.classList.contains('mk-cursor__chip--circle')).toBe(false);
    expect(layer.querySelector('.mk-cursor__icon')!.textContent).toBe('content_copy');
    // Motion 800/35: not there after one frame, there after a second.
    const start = { ...cursor.position };
    cursor.update(1);
    expect(cursor.position.x).toBeGreaterThan(start.x);
    expect(cursor.position.x).toBeLessThan(300);
    for (let i = 0; i < 60; i++) cursor.update(1);
    expect(cursor.position.x).toBeCloseTo(300, 0);
    expect(cursor.position.y).toBeCloseTo(200, 0);
    expect(layer.style.transform).toContain('translate3d(300');
    point('pointerover', host.querySelector('p')!);
    expect(cursor.visible).toBe(false);
    cursor.destroy();
    expect(layer.innerHTML).toBe('');
    expect(layer.hasAttribute('class')).toBe(false);
    expect(layer.hasAttribute('aria-hidden')).toBe(false);
  });

  test("label tone from the background under the pointer (Dousan's luminance)", () => {
    const host = mount(`${markup}<section id="dark" style="background-color: rgb(10, 10, 10)"><span>x</span></section>`);
    const cursor = createCursor(host.querySelector<HTMLElement>('#c'));
    point('pointerover', host.querySelector('a')!);
    const dark = host.querySelector('#dark span')!;
    document.elementFromPoint = () => dark;
    cursor.update(1);
    expect(cursor.tone).toBe('dark');
    document.elementFromPoint = () => document.body;
    cursor.update(1);
    expect(cursor.tone).toBe('light');
    cursor.destroy();
  });

  test('touch screens and reduced motion: no custom cursor', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({ matches: query.includes('coarse'), media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
    );
    const layer = mount('<div></div>').firstElementChild as HTMLElement;
    const cursor = createCursor(layer);
    expect(layer.innerHTML).toBe('');
    cursor.destroy();
    vi.restoreAllMocks();
    media.reduced = true;
    const still = createCursor(layer, { variant: 'dot' });
    expect(layer.innerHTML).toBe('');
    still.destroy();
  });
});

describe('cursor dot (Siena)', () => {
  const markup = `<section id="zone"><div id="c"></div><p data-mk-cursor="Arrastra">a</p><a href="#" data-mk-cursor-hide>b</a></section>`;

  test('replaces the cursor in its zone, eases after the pointer, presses and hides', () => {
    const host = mount(markup);
    const zone = host.querySelector<HTMLElement>('#zone')!;
    const layer = host.querySelector<HTMLElement>('#c')!;
    const cursor = createCursor(layer, { variant: 'dot', text: 'Scroll' });
    expect(zone.hasAttribute('data-mk-cursor-zone')).toBe(true);
    expect(layer.querySelector('.mk-cursor__word')!.textContent).toBe('Scroll');
    expect(layer.querySelectorAll('.mk-cursor__arrow')).toHaveLength(2);
    point('pointerenter', zone, 100, 100);
    point('pointermove', window, 100, 100);
    expect(cursor.visible).toBe(true);
    point('pointermove', window, 200, 100);
    cursor.update(1);
    expect(cursor.position.x).toBeCloseTo(120); // lerp .2
    point('pointerover', host.querySelector('p')!);
    expect(layer.querySelector('.mk-cursor__word')!.textContent).toBe('Arrastra');
    point('pointerdown', zone);
    expect(layer.hasAttribute('data-mk-pressed')).toBe(true);
    point('pointerup', window);
    expect(layer.hasAttribute('data-mk-pressed')).toBe(false);
    point('pointerover', host.querySelector('a')!);
    expect(layer.hasAttribute('data-mk-hidden')).toBe(true);
    point('pointerover', host.querySelector('p')!);
    expect(layer.hasAttribute('data-mk-hidden')).toBe(false);
    point('pointerleave', zone);
    expect(cursor.visible).toBe(false);
    cursor.destroy();
    expect(zone.hasAttribute('data-mk-cursor-zone')).toBe(false);
    expect(layer.innerHTML).toBe('');
  });
});

describe('<mk-cursor> and <Cursor />', () => {
  test('mount and clean up', () => {
    defineElements(['mk-cursor']);
    const host = mount('<section><mk-cursor variant="dot" text="Drag" arrows="x"></mk-cursor></section>');
    const element = host.querySelector('mk-cursor') as MkCursorElement;
    expect(element.classList.contains('mk-cursor--dot')).toBe(true);
    expect(element.querySelector('.mk-cursor__word')!.textContent).toBe('Drag');
    expect(element.getAttribute('data-mk-arrows')).toBe('x');
    element.remove();
    expect(element.innerHTML).toBe('');
    const { container, unmount } = render(<Cursor />);
    expect(container.querySelector('.mk-cursor--chip .mk-cursor__chip')).not.toBeNull();
    unmount();
  });
});
