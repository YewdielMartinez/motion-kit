import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { mount } from '../helpers';
import { media } from '../setup';
import { createHoverCard } from '../../src/components/hover-card/engine';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });
const setup = () => {
  const root = mount('<div><button data-mk-hover-trigger>Preview</button><section data-mk-hover-panel hidden><a href="#detail">Details</a></section></div>').firstElementChild as HTMLElement;
  return { root, trigger: root.querySelector('button')!, panel: root.querySelector<HTMLElement>('section')!, link: root.querySelector('a')! };
};

describe('hover-card', () => {
  const rect = (left: number, width: number) => () => ({ left, width, right: left + width, top: 300, bottom: 340, height: 40, x: left, y: 300, toJSON: () => ({}) }) as DOMRect;

  test('it grows out of its trigger and, when the pointer leaves, folds back into it before hiding', () => {
    const { root, trigger, panel } = setup();
    root.getBoundingClientRect = rect(100, 200);
    trigger.getBoundingClientRect = rect(100, 80);
    panel.getBoundingClientRect = rect(100, 240);
    const instance = createHoverCard(root, { openDelay: 0, closeDelay: 0 });
    fireEvent.pointerEnter(root);
    vi.advanceTimersByTime(0);
    // The panel scales about the trigger's centre (140 − 100 = 40 px from its left edge).
    expect(root.style.getPropertyValue('--mk-hover-origin-x')).toBe('40px');
    fireEvent.pointerLeave(root);
    vi.advanceTimersByTime(0);
    expect(instance.isOpen).toBe(false);
    expect(root.hasAttribute('data-mk-closing')).toBe(true);
    expect(panel.hidden).toBe(false);
    vi.advanceTimersByTime(400);
    expect(panel.hidden).toBe(true);
    expect(root.hasAttribute('data-mk-closing')).toBe(false);
    // Back in before the fold ends: it opens again without hiding.
    fireEvent.pointerEnter(root);
    vi.advanceTimersByTime(0);
    fireEvent.pointerLeave(root);
    vi.advanceTimersByTime(0);
    fireEvent.pointerEnter(root);
    vi.advanceTimersByTime(0);
    vi.advanceTimersByTime(400);
    expect(panel.hidden).toBe(false);
    expect(root.hasAttribute('data-mk-closing')).toBe(false);
    instance.destroy();
  });

  test('with reduced motion it hides at once', () => {
    media.reduced = true;
    try {
      const { root, panel } = setup();
      const instance = createHoverCard(root, { openDelay: 0, closeDelay: 0 });
      fireEvent.pointerEnter(root);
      vi.advanceTimersByTime(0);
      fireEvent.pointerLeave(root);
      vi.advanceTimersByTime(0);
      expect(panel.hidden).toBe(true);
      expect(root.hasAttribute('data-mk-closing')).toBe(false);
      instance.destroy();
    } finally {
      media.reduced = false;
    }
  });

  test('honors hover delays and allows crossing from trigger to interactive panel', () => {
    const { root, trigger, panel, link } = setup();
    const onOpenChange = vi.fn();
    const instance = createHoverCard(root, { openDelay: 100, closeDelay: 150, onOpenChange });
    fireEvent.pointerEnter(root);
    vi.advanceTimersByTime(99);
    expect(panel.hidden).toBe(true);
    vi.advanceTimersByTime(1);
    expect(panel.hidden).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    link.focus();
    fireEvent.pointerLeave(root);
    vi.advanceTimersByTime(200);
    expect(instance.isOpen).toBe(true);
    link.blur();
    vi.advanceTimersByTime(149);
    expect(instance.isOpen).toBe(true);
    vi.advanceTimersByTime(1);
    expect(instance.isOpen).toBe(false);
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    instance.destroy();
  });

  test('focus and tap open immediately, Escape returns focus and an outside pointer closes', () => {
    const { root, trigger, panel, link } = setup();
    const instance = createHoverCard(root);
    trigger.focus();
    expect(instance.isOpen).toBe(true);
    link.focus();
    fireEvent.keyDown(link, { key: 'Escape' });
    expect(instance.isOpen).toBe(false);
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    expect(instance.isOpen).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(instance.isOpen).toBe(false);
    instance.destroy();
  });

  test('destroy cancels delayed open, restores author attributes and removes every listener', () => {
    const { root, trigger, panel } = setup();
    const before = root.outerHTML;
    const onOpenChange = vi.fn();
    const instance = createHoverCard(root, { openDelay: 250, onOpenChange });
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
    fireEvent.pointerEnter(root);
    instance.destroy();
    instance.destroy();
    vi.advanceTimersByTime(500);
    expect(root.outerHTML).toBe(before);
    expect(onOpenChange).not.toHaveBeenCalled();
    trigger.click();
    trigger.focus();
    instance.open();
    vi.runAllTimers();
    expect(root.outerHTML).toBe(before);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('leaving before open delay elapses never flashes the preview', () => {
    const { root, panel } = setup();
    const onOpenChange = vi.fn();
    const instance = createHoverCard(root, { openDelay: 120, closeDelay: 80, onOpenChange });
    fireEvent.pointerEnter(root);
    vi.advanceTimersByTime(20);
    fireEvent.pointerLeave(root);
    vi.advanceTimersByTime(500);
    expect(panel.hidden).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
    instance.destroy();
  });
});

describe('hover-card edge placement', () => {
  test('it shifts by the panel layout width, not its scaled entrance box', () => {
    const root = mount('<div><button data-mk-hover-trigger>Preview</button><section data-mk-hover-panel hidden>x</section></div>').firstElementChild as HTMLElement;
    const panel = root.querySelector<HTMLElement>('section')!;
    const box = (left: number, width: number) => () => ({ left, width, right: left + width, top: 300, bottom: 340, height: 40, x: left, y: 300, toJSON: () => ({}) }) as DOMRect;
    root.getBoundingClientRect = box(innerWidth - 100, 100);
    root.querySelector('button')!.getBoundingClientRect = box(innerWidth - 100, 100);
    panel.getBoundingClientRect = box(innerWidth - 100, 210); // scale(.7) of 300
    Object.defineProperty(panel, 'offsetWidth', { value: 300 });
    Object.defineProperty(panel, 'offsetHeight', { value: 100 });
    const instance = createHoverCard(root, { openDelay: 0 });
    instance.open();
    expect(root.style.getPropertyValue('--mk-hover-shift')).toBe(`${innerWidth - 12 - 300 - (innerWidth - 100)}px`);
    instance.destroy();
  });
});

describe('hover-card inside a clipping container', () => {
  test('stays inside an ancestor with overflow: hidden, not only inside the viewport', () => {
    const clip = mount('<div style="overflow:hidden"><div><button data-mk-hover-trigger>Junto al borde</button><section data-mk-hover-panel hidden>x</section></div></div>').firstElementChild as HTMLElement;
    const root = clip.firstElementChild as HTMLElement;
    const panel = root.querySelector<HTMLElement>('section')!;
    const box = (left: number, width: number) => () => ({ left, width, right: left + width, top: 100, bottom: 140, height: 40, x: left, y: 100, toJSON: () => ({}) }) as DOMRect;
    // A 300 px wide card (x 0–300) in a wider window; the trigger sits at x 200.
    clip.getBoundingClientRect = () => ({ left: 0, width: 300, right: 300, top: 0, bottom: 600, height: 600, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    root.getBoundingClientRect = box(200, 90);
    root.querySelector('button')!.getBoundingClientRect = box(200, 90);
    Object.defineProperty(panel, 'offsetWidth', { value: 240 });
    Object.defineProperty(panel, 'offsetHeight', { value: 160 });
    const instance = createHoverCard(root, { openDelay: 0 });
    instance.open();
    // The panel's right edge (200 + 240 + shift) stays 12 px inside the card's 300.
    expect(root.style.getPropertyValue('--mk-hover-shift')).toBe(`${300 - 12 - 240 - 200}px`);
    instance.destroy();
  });
});
