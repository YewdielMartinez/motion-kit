import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createScrollArea, type ScrollAreaOptions } from '../../src/components/scroll-area/engine';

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
const size = (el: Element, sizes: Record<string, number>) => {
  for (const [name, value] of Object.entries(sizes)) Object.defineProperty(el, name, { configurable: true, value });
};

/** A 400 × 300 area at (0, 100) whose content is 1200 px tall (and as wide as the area). */
const area = (options: ScrollAreaOptions = {}, html = '<p>Uno</p><p>Dos</p>') => {
  const root = mount(`<div class="mk-scroll-area">${html}</div>`).firstElementChild as HTMLElement;
  const before = root.outerHTML;
  const instance = createScrollArea(root, options);
  const view = instance.viewport!;
  size(view, { scrollHeight: 1200, clientHeight: 300, scrollWidth: 400, clientWidth: 400 });
  view.getBoundingClientRect = rect(100, 300);
  const rail = root.querySelector<HTMLElement>('[data-mk-scroll-rail][data-mk-axis="y"]')!;
  size(rail, { clientHeight: 300 });
  rail.getBoundingClientRect = rect(100, 300, 386, 14);
  instance.refresh();
  // The overflow that just appeared flashes the bars; let that settle.
  vi.runOnlyPendingTimers();
  const thumb = rail.querySelector<HTMLElement>('[data-mk-scroll-thumb]')!;
  const scrollTo = (top: number) => {
    view.scrollTop = top;
    view.dispatchEvent(new Event('scroll'));
  };
  return { root, before, instance, view, rail, thumb, scrollTo };
};

describe('scroll area', () => {
  for (const reduced of [false, true]) {
    test(`wraps the content in a viewport; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const { root, before, instance, view } = area({ backToTop: true });
      expect(view.parentElement).toBe(root);
      expect(view.textContent).toBe('UnoDos');
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('an existing viewport is used as it is and keeps its attributes', () => {
    const root = mount('<div class="mk-scroll-area"><div data-mk-scroll-viewport="" class="list" style="padding: 8px">x</div></div>').firstElementChild as HTMLElement;
    const before = root.outerHTML;
    const view = root.querySelector<HTMLElement>('.list')!;
    const instance = createScrollArea(root, { viewport: view });
    expect(instance.viewport).toBe(view);
    expect(root.children[0]).toBe(view);
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('the viewport is a focusable named region; the bars are scrollbars that control it', () => {
    const { view, rail, root } = area({ label: 'Notas' });
    expect(view.getAttribute('tabindex')).toBe('0');
    expect(view.getAttribute('role')).toBe('region');
    expect(view.getAttribute('aria-label')).toBe('Notas');
    expect(rail.getAttribute('role')).toBe('scrollbar');
    expect(rail.getAttribute('aria-controls')).toBe(view.id);
    expect(rail.getAttribute('aria-orientation')).toBe('vertical');
    // Content as wide as the area: no horizontal bar.
    expect(root.querySelector<HTMLElement>('[data-mk-axis="x"]')!.hidden).toBe(true);
  });

  test('decorative bars and a non-focusable viewport stay out of the way (a menu)', () => {
    const { view, rail } = area({ decorative: true, focusable: false });
    expect(view.hasAttribute('tabindex')).toBe(false);
    expect(rail.getAttribute('aria-hidden')).toBe('true');
    expect(rail.hasAttribute('role')).toBe(false);
  });

  test('the thumb is as long as the view is of the content and follows the scroll', () => {
    const { rail, thumb, root, scrollTo } = area();
    expect(rail.hidden).toBe(false);
    expect(root.hasAttribute('data-mk-overflow-y')).toBe(true);
    expect(thumb.style.height).toBe('75px');
    scrollTo(450);
    expect(rail.getAttribute('aria-valuenow')).toBe('50');
    expect(thumb.style.transform).toBe('translate3d(0, 112.5px, 0)');
  });

  test('content that starts to overflow (a menu opening) shows its bar for a moment', () => {
    const root = mount('<div class="mk-scroll-area"><p>x</p></div>').firstElementChild as HTMLElement;
    const instance = createScrollArea(root, { idle: 600 });
    expect(root.hasAttribute('data-mk-active')).toBe(false);
    size(instance.viewport!, { scrollHeight: 900, clientHeight: 300 });
    instance.refresh();
    expect(root.hasAttribute('data-mk-active')).toBe(true);
    vi.advanceTimersByTime(700);
    expect(root.hasAttribute('data-mk-active')).toBe(false);
  });

  test('scrolling shows the bars, which hide after idle unless the pointer is over the area', () => {
    const { root, scrollTo } = area({ idle: 600 });
    expect(root.hasAttribute('data-mk-active')).toBe(false);
    scrollTo(100);
    expect(root.hasAttribute('data-mk-active')).toBe(true);
    vi.advanceTimersByTime(700);
    expect(root.hasAttribute('data-mk-active')).toBe(false);
    root.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(root.hasAttribute('data-mk-active')).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(root.hasAttribute('data-mk-active')).toBe(true);
    root.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    vi.advanceTimersByTime(700);
    expect(root.hasAttribute('data-mk-active')).toBe(false);
  });

  test("'scroll' ignores hovering the area; 'always' shows the bars while there is overflow", () => {
    const scroll = area({ visibility: 'scroll' });
    scroll.root.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(scroll.root.hasAttribute('data-mk-active')).toBe(false);
    const always = area({ visibility: 'always' });
    expect(always.root.hasAttribute('data-mk-active')).toBe(true);
  });

  test('the edges fade as deep as the content hidden past them, up to the fade size', () => {
    const { view, scrollTo, root } = area();
    expect(root.hasAttribute('data-mk-fade')).toBe(true);
    expect(view.style.getPropertyValue('--mk-scroll-fade-top')).toBe('0px');
    expect(view.style.getPropertyValue('--mk-scroll-fade-bottom')).toBe('24px');
    scrollTo(890);
    expect(view.style.getPropertyValue('--mk-scroll-fade-top')).toBe('24px');
    expect(view.style.getPropertyValue('--mk-scroll-fade-bottom')).toBe('10px');
    const plain = area({ fade: false });
    expect(plain.root.hasAttribute('data-mk-fade')).toBe(false);
    expect(plain.view.style.getPropertyValue('--mk-scroll-fade-top')).toBe('');
  });

  test('a click on the rail goes so the thumb centres under the pointer', () => {
    const { rail, view } = area();
    rail.dispatchEvent(new PointerEvent('pointerdown', { clientY: 250, bubbles: true }));
    // (150 − 37.5) / (300 − 75) = .5 of the 900 px range.
    expect(view.scrollTop).toBe(450);
  });

  test('dragging the thumb scrolls with no delay and paints in the same event', () => {
    const { rail, thumb, view, root } = area();
    thumb.getBoundingClientRect = rect(100, 75, 386, 14);
    thumb.dispatchEvent(new PointerEvent('pointerdown', { clientY: 110, pointerId: 3, bubbles: true }));
    expect(rail.hasAttribute('data-mk-dragging')).toBe(true);
    expect(root.hasAttribute('data-mk-active')).toBe(true);
    window.dispatchEvent(new PointerEvent('pointermove', { clientY: 110 + 225, pointerId: 3 }));
    expect(view.scrollTop).toBe(900);
    expect(thumb.style.transform).toBe('translate3d(0, 225px, 0)');
    // Another pointer does not move it.
    window.dispatchEvent(new PointerEvent('pointermove', { clientY: 110, pointerId: 9 }));
    expect(view.scrollTop).toBe(900);
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3 }));
    expect(rail.hasAttribute('data-mk-dragging')).toBe(false);
    expect(view.style.getPropertyValue('scroll-behavior')).toBe('');
  });

  test('scrollTo() jumps without animation and reports progress', () => {
    const onScroll = vi.fn();
    const { instance, view } = area({ onScroll });
    instance.scrollTo({ top: 300 }, { animate: false });
    view.dispatchEvent(new Event('scroll'));
    expect(view.scrollTop).toBe(300);
    expect(onScroll).toHaveBeenLastCalledWith({ x: 0, y: 1 / 3 });
  });

  test('back to top shows after a view of scrolling, goes up and leaves the focus in the area', () => {
    const { root, view, scrollTo } = area({ backToTop: true });
    const button = root.querySelector<HTMLButtonElement>('[data-mk-scroll-top]')!;
    expect(button.getAttribute('aria-label')).toBe('Volver arriba');
    expect(button.hidden).toBe(true);
    scrollTo(320);
    expect(button.hidden).toBe(false);
    button.focus();
    button.click();
    expect(view.scrollTop).toBe(0);
    view.dispatchEvent(new Event('scroll'));
    expect(button.hidden).toBe(true);
    expect(document.activeElement).toBe(view);
  });

  test('a number sets the distance that shows back to top', () => {
    const { root, scrollTo } = area({ backToTop: 100 });
    scrollTo(120);
    expect(root.querySelector<HTMLButtonElement>('[data-mk-scroll-top]')!.hidden).toBe(false);
  });
});
