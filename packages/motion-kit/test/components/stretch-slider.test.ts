import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createStretchSlider } from '../../src/components/stretch-slider/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (html = '<div class="mk-stretch-slider"></div>') => mount(html).firstElementChild as HTMLElement;
const inputOf = (root: HTMLElement) => root.querySelector('input') as HTMLInputElement;

describe('stretch-slider', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-stretch-slider"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createStretchSlider(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('starts in the middle of the range and configures the native input', () => {
    const root = setup();
    const slider = createStretchSlider(root, { min: 0, max: 200, name: 'vol', label: 'Volumen' });
    const input = inputOf(root);
    expect(slider.value).toBe(100);
    expect(input.type).toBe('range');
    expect(input.min).toBe('0');
    expect(input.max).toBe('200');
    expect(input.name).toBe('vol');
    expect(input.getAttribute('aria-label')).toBe('Volumen');
  });

  test('uses an authored input and does not overwrite its aria-label', () => {
    const root = setup('<div><input type="range" value="30" aria-label="Mio" /></div>');
    const authored = inputOf(root);
    const slider = createStretchSlider(root, { label: 'Otro' });
    expect(root.querySelectorAll('input')).toHaveLength(1);
    expect(slider.value).toBe(30);
    expect(authored.getAttribute('aria-label')).toBe('Mio');
    slider.destroy();
    expect(authored.getAttribute('aria-label')).toBe('Mio');
  });

  test('setValue clamps to the range and snaps to the step', () => {
    const root = setup();
    const slider = createStretchSlider(root, { min: 0, max: 100, step: 5, value: 10 });
    slider.setValue(999);
    expect(slider.value).toBe(100);
    slider.setValue(-50);
    expect(slider.value).toBe(0);
    slider.setValue(23);
    expect(slider.value).toBe(25);
    slider.setValue(Number.NaN);
    expect(slider.value).toBe(25);
  });

  test('the native input stays in sync with the value', () => {
    const root = setup();
    const slider = createStretchSlider(root, { min: 0, max: 100, step: 10, value: 50 });
    const input = inputOf(root);
    expect(input.value).toBe('50');
    slider.setValue(73);
    expect(input.value).toBe('70');
  });

  test('decimal steps avoid float noise', () => {
    const root = setup();
    const slider = createStretchSlider(root, { min: 0, max: 1, step: 0.1, value: 0 });
    slider.setValue(0.3);
    expect(slider.value).toBe(0.3);
    expect(inputOf(root).value).toBe('0.3');
  });

  test('stepped mode snaps to stepSize, draws inner ticks and marks the root', () => {
    const root = setup();
    const slider = createStretchSlider(root, { isStepped: true, stepSize: 25, value: 0 });
    slider.setValue(60);
    expect(slider.value).toBe(50);
    expect(root.hasAttribute('data-mk-stepped')).toBe(true);
    expect(root.querySelectorAll('[data-mk-part="ticks"] > span')).toHaveLength(3);
    expect(root.querySelectorAll('[data-mk-part="ticks"] > span[data-mk-on]')).toHaveLength(2);
  });

  test('setValue emits mk:input and mk:change with the previous value, and the callbacks', () => {
    const root = setup();
    const calls: number[] = [];
    const commits: number[] = [];
    const inputs: number[] = [];
    const changes: Array<{ value: number; previous: number }> = [];
    root.addEventListener('mk:input', (e) => inputs.push((e as CustomEvent).detail.value));
    root.addEventListener('mk:change', (e) => changes.push((e as CustomEvent).detail));
    const slider = createStretchSlider(root, { value: 20, onChange: (v) => calls.push(v), onCommit: (v) => commits.push(v) });
    slider.setValue(40);
    slider.setValue(40);
    expect(calls).toEqual([40]);
    expect(commits).toEqual([40]);
    expect(inputs).toEqual([40]);
    expect(changes).toEqual([{ value: 40, previous: 20 }]);
  });

  test('setValue(…, false) is silent but updates the value', () => {
    const root = setup();
    let notified = 0;
    root.addEventListener('mk:input', () => notified++);
    root.addEventListener('mk:change', () => notified++);
    const slider = createStretchSlider(root, { value: 20, onChange: () => notified++, onCommit: () => notified++ });
    slider.setValue(60, false);
    expect(slider.value).toBe(60);
    expect(notified).toBe(0);
  });

  test('keyboard-driven input events update the value and notify', () => {
    const root = setup();
    const seen: number[] = [];
    const slider = createStretchSlider(root, { value: 50, onChange: (v) => seen.push(v) });
    const input = inputOf(root);
    input.value = '55';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(slider.value).toBe(55);
    expect(seen).toEqual([55]);
    const changes: unknown[] = [];
    root.addEventListener('mk:change', (e) => changes.push((e as CustomEvent).detail));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(changes).toEqual([{ value: 55, previous: 50 }]);
  });

  test('marks the bounds with data-mk-at-min / data-mk-at-max', () => {
    const root = setup();
    const slider = createStretchSlider(root, { value: 50 });
    slider.setValue(0);
    expect(root.hasAttribute('data-mk-at-min')).toBe(true);
    slider.setValue(100);
    expect(root.hasAttribute('data-mk-at-min')).toBe(false);
    expect(root.hasAttribute('data-mk-at-max')).toBe(true);
  });

  test('formatValue drives aria-valuetext', () => {
    const root = setup();
    const slider = createStretchSlider(root, { value: 10, formatValue: (n) => `${n} %` });
    slider.setValue(30);
    expect(inputOf(root).getAttribute('aria-valuetext')).toBe('30 %');
    expect(root.querySelector('[data-mk-part="value"]')).not.toBeNull();
  });

  test('showValue false omits the value; icons and colour options are applied', () => {
    const root = setup();
    createStretchSlider(root, { showValue: false, leftIcon: 'volume_mute', rightIcon: 'volume_up', fillColor: '#f00', height: 10 });
    expect(root.querySelector('[data-mk-part="value"]')).toBeNull();
    expect(root.querySelector('[data-mk-side="left"] .mk-icon')?.textContent).toBe('volume_mute');
    expect(root.querySelector('[data-mk-side="right"] .mk-icon')?.textContent).toBe('volume_up');
    expect(root.style.getPropertyValue('--mk-stretch-fill')).toBe('#f00');
    expect(root.style.getPropertyValue('--mk-stretch-height')).toBe('10px');
  });

  test('valuePosition and disabled reach the markup', () => {
    const root = setup();
    createStretchSlider(root, { valuePosition: 'top', disabled: true });
    expect(root.getAttribute('data-mk-value-position')).toBe('top');
    expect(inputOf(root).disabled).toBe(true);
  });

  test('writes the ratio variable and reflects the value in it', () => {
    media.reduced = true;
    const root = setup();
    const slider = createStretchSlider(root, { value: 0 });
    expect(root.style.getPropertyValue('--mk-stretch-ratio')).toBe('0.0000');
    slider.setValue(100);
    expect(root.style.getPropertyValue('--mk-stretch-ratio')).toBe('1.0000');
  });

  test('an invalid max falls back to min + 100', () => {
    const root = setup();
    const slider = createStretchSlider(root, { min: 10, max: 5, value: 500 });
    expect(slider.value).toBe(110);
  });

  test('a null root returns an inert instance', () => {
    const slider = createStretchSlider(null);
    expect(() => {
      slider.setValue(3);
      slider.destroy();
    }).not.toThrow();
  });

  test('setValue after destroy does nothing', () => {
    const root = setup();
    const slider = createStretchSlider(root, { value: 20 });
    slider.destroy();
    slider.setValue(80);
    expect(slider.value).toBe(20);
  });
});
