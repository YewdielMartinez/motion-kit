import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createScrollIsland } from '../../src/components/scroll-island/engine';

beforeEach(() => {
  media.reduced = true;
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const rect = (top: number, height: number, left = 0, width = 400) => () => ({ top, height, left, width, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

/** A 400 × 300 scroller at (100, 100) holding 1200 px of content with three sections. */
const scroller = () => {
  const root = mount('<div class="box"><h2>Inicio</h2><p>…</p><h2>Precios</h2><p>…</p><h3>Preguntas</h3></div>').firstElementChild as HTMLElement;
  Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 1200 });
  Object.defineProperty(root, 'clientHeight', { configurable: true, value: 300 });
  root.getBoundingClientRect = rect(100, 300, 100);
  const [inicio, precios, preguntas] = [...root.querySelectorAll<HTMLElement>('h2, h3')];
  // Where each heading sits for a given scrollTop (content offsets 0, 500 and 900).
  const place = () => {
    inicio!.getBoundingClientRect = rect(100 - root.scrollTop, 30);
    precios!.getBoundingClientRect = rect(600 - root.scrollTop, 30);
    preguntas!.getBoundingClientRect = rect(1000 - root.scrollTop, 30);
  };
  place();
  const scrollTo = (top: number) => {
    root.scrollTop = top;
    place();
    root.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(20);
  };
  return { root, scrollTo };
};
const island = () => document.querySelector<HTMLElement>('[data-mk-scroll-island]')!;
const pointer = (x: number, y: number) => window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }));

describe('scroll island', () => {
  test('replaces the native bar: an overlay outside assistive tech, the scroller marked; destroy restores', () => {
    const { root } = scroller();
    const before = root.outerHTML;
    const instance = createScrollIsland(root);
    expect(island().getAttribute('aria-hidden')).toBe('true');
    expect(root.hasAttribute('data-mk-scroll-island-host')).toBe(true);
    expect(island().dataset.mkState).toBe('hidden');
    instance.destroy();
    expect(document.querySelector('[data-mk-scroll-island]')).toBeNull();
    expect(root.outerHTML).toBe(before);
  });

  test('scrolling shows the thin bar with the position, which goes away when scrolling stops', () => {
    const { root, scrollTo } = scroller();
    createScrollIsland(root, { idle: 600 });
    scrollTo(450);
    expect(island().dataset.mkState).toBe('bar');
    expect(island().querySelector('[data-mk-island-percent]')!.textContent).toBe('50 %');
    vi.advanceTimersByTime(700);
    expect(island().dataset.mkState).toBe('hidden');
  });

  test('the pointer near the edge turns it into the island with the current section; far away it goes back', () => {
    const { root, scrollTo } = scroller();
    const onSection = vi.fn();
    createScrollIsland(root, { onSection });
    scrollTo(520);
    pointer(490, 250);
    expect(island().dataset.mkState).toBe('island');
    expect(island().querySelector('[data-mk-island-section]')!.textContent).toBe('Precios');
    expect(onSection).toHaveBeenLastCalledWith('Precios');
    pointer(200, 250);
    expect(island().dataset.mkState).toBe('bar');
  });

  test('a click on the rail goes there; a drag of the island scrolls', () => {
    const { root, scrollTo } = scroller();
    root.scrollTo = vi.fn() as unknown as typeof root.scrollTo;
    createScrollIsland(root);
    scrollTo(0);
    pointer(490, 250);
    const rail = island().querySelector<HTMLElement>('[data-mk-island-rail]')!;
    rail.dispatchEvent(new PointerEvent('pointerdown', { clientX: 495, clientY: 400, button: 0, bubbles: true, pointerType: 'mouse' }));
    // The bottom of the track (300 px tall, minus its insets) is the end: 900 px down.
    expect(root.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ top: 900 }));
    const thumb = island().querySelector<HTMLElement>('[data-mk-island-thumb]')!;
    thumb.dispatchEvent(new PointerEvent('pointerdown', { clientX: 490, clientY: 120, button: 0, bubbles: true, pointerId: 1, pointerType: 'mouse' }));
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 490, clientY: 260, pointerId: 1, pointerType: 'mouse' }));
    expect(root.scrollTop).toBeGreaterThan(0);
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 490, clientY: 260, pointerId: 1, pointerType: 'mouse' }));
  });

  test('a wide section capsule stays expanded while the pointer crosses its label', () => {
    const { scrollTo } = scroller();
    const instance = createScrollIsland(document.querySelector<HTMLElement>('.box'));
    scrollTo(120);
    pointer(490, 220);
    const thumb = island().querySelector<HTMLElement>('[data-mk-island-thumb]')!;
    thumb.getBoundingClientRect = rect(200, 36, 270, 224);
    // The label is inside the capsule but beyond the edge's 56 px reach.
    pointer(390, 220);
    expect(island().dataset.mkState).toBe('island');
    pointer(200, 220);
    expect(island().dataset.mkState).toBe('bar');
    instance.destroy();
  });

  test('content that fits shows nothing', () => {
    const { root } = scroller();
    Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 300 });
    createScrollIsland(root);
    root.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(20);
    pointer(490, 250);
    expect(island().dataset.mkState).toBe('hidden');
  });

  test('dragging temporarily overrides smooth scrolling and restores the authored style', () => {
    const { root, scrollTo } = scroller();
    root.style.scrollBehavior = 'smooth';
    const instance = createScrollIsland(root);
    scrollTo(100); pointer(490, 250);
    const thumb = island().querySelector<HTMLElement>('[data-mk-island-thumb]')!;
    thumb.dispatchEvent(new PointerEvent('pointerdown', { clientX: 490, clientY: 120, button: 0, bubbles: true, pointerId: 1, pointerType: 'mouse' }));
    expect(root.style.scrollBehavior).toBe('auto');
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse' }));
    expect(root.style.scrollBehavior).toBe('smooth');
    instance.destroy();
    expect(root.style.scrollBehavior).toBe('smooth');
  });
});

describe('scroll island over a hidden scroller', () => {
  test('stays hidden while the scroller is hidden (a collapsed tab) and returns when it shows', () => {
    const { root, scrollTo } = scroller();
    let visible = false;
    (root as HTMLElement & { checkVisibility: () => boolean }).checkVisibility = () => visible;
    createScrollIsland(root, { persistent: true });
    expect(island().dataset.mkState).toBe('hidden');
    scrollTo(450);
    expect(island().dataset.mkState).toBe('hidden');
    pointer(490, 250);
    expect(island().dataset.mkState).toBe('hidden');
    visible = true;
    window.dispatchEvent(new Event('resize'));
    expect(island().dataset.mkState).toBe('bar');
  });
});
