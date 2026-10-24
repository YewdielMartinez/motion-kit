import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { mount } from '../helpers';
import { createHoverCard } from '../../src/components/hover-card/engine';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });
const setup = () => {
  const root = mount('<div><button data-mk-hover-trigger>Preview</button><section data-mk-hover-panel hidden><a href="#detail">Details</a></section></div>').firstElementChild as HTMLElement;
  return { root, trigger: root.querySelector('button')!, panel: root.querySelector<HTMLElement>('section')!, link: root.querySelector('a')! };
};

describe('hover-card', () => {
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
