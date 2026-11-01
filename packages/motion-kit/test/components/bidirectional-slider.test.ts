import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createBidirectionalSlider } from '../../src/components/bidirectional-slider/engine';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html = '') => mount(`<div class="mk-bidirectional-slider">${html}</div>`).firstElementChild as HTMLElement;
const parts = (root: HTMLElement) => ({
  input: root.querySelector<HTMLInputElement>('input[type="range"]')!,
  fill: root.querySelector<HTMLElement>('[data-mk-bislider-fill]')!,
  bubble: root.querySelector<HTMLElement>('[data-mk-bislider-bubble]')!,
  less: root.querySelector<HTMLButtonElement>('[data-mk-bislider-less]')!,
  more: root.querySelector<HTMLButtonElement>('[data-mk-bislider-more]')!,
});

describe('bidirectional slider', () => {
  for (const reduced of [false, true]) {
    test(`a native range around the origin; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const instance = createBidirectionalSlider(root, { label: 'Volumen', value: 24 });
      const { input, bubble } = parts(root);
      expect([input.min, input.max, input.value]).toEqual(['-100', '100', '24']);
      expect(input.getAttribute('aria-label')).toBe('Volumen');
      expect(input.getAttribute('aria-valuetext')).toBe('+24');
      expect(bubble.textContent).toBe('+24');
      expect(root.dataset.mkSide).toBe('more');
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('the fill runs from the origin to the value, either side', () => {
    const root = host();
    const slider = createBidirectionalSlider(root, { value: 50 });
    const { fill } = parts(root);
    expect([fill.style.left, fill.style.width]).toEqual(['50%', '25%']);
    slider.setValue(-50);
    expect([fill.style.left, fill.style.width]).toEqual(['25%', '25%']);
    expect(root.dataset.mkSide).toBe('less');
    expect(parts(root).bubble.textContent).toBe('−50');
  });

  test('input follows; change commits once; a double click goes back to the origin', () => {
    const root = host();
    const onInput = vi.fn();
    const onChange = vi.fn();
    const slider = createBidirectionalSlider(root, { onInput, onChange });
    const { input } = parts(root);
    input.value = '30';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onInput).toHaveBeenLastCalledWith(30);
    expect(slider.value).toBe(30);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onChange).toHaveBeenCalledTimes(1);
    input.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(slider.value).toBe(0);
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  test('− and + step it and repeat while held; values stay inside min…max on the step', () => {
    vi.useFakeTimers();
    const root = host();
    const onChange = vi.fn();
    const slider = createBidirectionalSlider(root, { min: -10, max: 10, step: 2, value: 6, onChange });
    const { more, less } = parts(root);
    more.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    expect(slider.value).toBe(8);
    vi.advanceTimersByTime(400);
    expect(slider.value).toBe(10);
    vi.advanceTimersByTime(1000);
    expect(slider.value).toBe(10);
    more.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect(onChange).toHaveBeenCalledTimes(1);
    less.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    less.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect(slider.value).toBe(8);
    slider.setValue(3.3);
    expect(slider.value).toBe(4);
  });

  test('an authored input keeps its name and goes back to its place; icons can go', () => {
    const root = host('<label>Balance <input type="range" name="balance" value="-20"></label>');
    const label = root.querySelector('label')!;
    const before = root.outerHTML;
    const slider = createBidirectionalSlider(root, { icons: false, origin: 0 });
    expect(slider.value).toBe(-20);
    expect(root.querySelector('[data-mk-bislider-less]')).toBeNull();
    expect(label.querySelector('input')).toBeNull();
    slider.destroy();
    expect(label.querySelector('input')!.name).toBe('balance');
    expect(root.outerHTML).toBe(before);
  });
});
