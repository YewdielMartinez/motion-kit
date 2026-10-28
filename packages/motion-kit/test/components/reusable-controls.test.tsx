import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { act, cleanup, render } from '@testing-library/react';
import { createElement, useState } from 'react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createProgress } from '../../src/components/progress/engine';
import { Progress } from '../../src/components/progress/react';
import { createRangeSlider } from '../../src/components/range-slider/engine';
import { RangeSlider } from '../../src/components/range-slider/react';
import { createSkeleton } from '../../src/components/skeleton/engine';
import { Skeleton } from '../../src/components/skeleton/react';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });

const slider = (pair = false) => {
  const host = mount(`<form><div class="mk-range-slider" style="color:red"><input data-mk-range-input type="range" min="0" max="10" value="2" style="color:blue">${pair ? '<input data-mk-range-input type="range" min="0" max="10" value="8">' : ''}<output data-mk-range-output>Original</output></div></form>`);
  const root = host.querySelector('div')!;
  return { root, inputs: [...root.querySelectorAll('input')], form: host.querySelector('form')! };
};

describe('progress', () => {
  test('clamps finite values, exposes limits, and removes the current value when indeterminate', () => {
    const root = document.createElement('div');
    const instance = createProgress(root, { min: 10, max: 90, value: 120, label: 'Upload', showValue: true });
    expect(root.getAttribute('role')).toBe('progressbar');
    expect(root.getAttribute('aria-valuemin')).toBe('10');
    expect(root.getAttribute('aria-valuemax')).toBe('90');
    expect(root.getAttribute('aria-valuenow')).toBe('90');
    expect(root.getAttribute('aria-label')).toBe('Upload');
    instance.setValue(Number.NaN);
    expect(instance.value).toBe(90);
    instance.setValue(null);
    expect(instance.value).toBeNull();
    expect(root.hasAttribute('aria-valuenow')).toBe(false);
    expect(root.querySelector('[aria-live]')).toBeNull();
    instance.setValue(-20);
    expect(instance.value).toBe(10);
    instance.destroy();
  });

  test('supports an SVG ring and restores authored nodes and attributes on destroy', () => {
    const root = mount('<div class="mk-progress" style="color:red" aria-label="Original"><span>Keep me</span></div>').firstElementChild as HTMLElement;
    const before = root.outerHTML;
    const original = root.firstChild;
    const instance = createProgress(root, { variant: 'ring', value: 25 });
    expect(root.querySelector('svg circle[stroke-dasharray]')).not.toBeNull();
    instance.destroy();
    instance.destroy();
    instance.setValue(90);
    expect(root.outerHTML).toBe(before);
    expect(root.firstChild).toBe(original);
  });

  test('React updates determinate and indeterminate props without leaking owned visuals', () => {
    const view = render(createElement(Progress, { value: 30, label: 'Upload' }));
    const root = view.getByRole('progressbar');
    view.rerender(createElement(Progress, { value: null, variant: 'ring', label: 'Processing' }));
    expect(root.hasAttribute('aria-valuenow')).toBe(false);
    expect(view.getByRole('progressbar', { name: 'Processing' })).toBe(root);
    expect(root.querySelectorAll('[data-mk-progress-visual]').length).toBe(1);
    view.rerender(createElement(Progress, { min: 5, max: 20, value: 15 }));
    expect(root.getAttribute('aria-valuenow')).toBe('15');
    view.unmount();
    expect(root.childNodes.length).toBe(0);
  });
});

describe('progress motion', () => {
  test('ARIA follows at once while the drawing glides; reduced motion jumps', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const instance = createProgress(root, { value: 20, showValue: true });
    expect(root.style.getPropertyValue('--mk-progress')).toBe('0.2000');
    instance.setValue(80);
    expect(root.getAttribute('aria-valuenow')).toBe('80');
    expect(root.style.getPropertyValue('--mk-progress')).toBe('0.2000');
    await new Promise((resolve) => setTimeout(resolve, 120));
    const midway = Number(root.style.getPropertyValue('--mk-progress'));
    expect(midway).toBeGreaterThan(0.2);
    expect(root.querySelector('[data-mk-part="value"] .mk-sr-only')?.textContent ?? root.querySelector('[data-mk-part="value"]')!.textContent).toBe('80 %');
    media.reduced = true;
    instance.setValue(10);
    expect(root.style.getPropertyValue('--mk-progress')).toBe('0.1000');
    expect(root.querySelector('[data-mk-part="value"]')!.textContent).toBe('10 %');
    instance.destroy();
    media.reduced = false;
  });
});

describe('range slider', () => {
  test('normalizes decimal steps and clamps ordered two-thumb values without NaN', () => {
    const { root, inputs } = slider(true);
    const instance = createRangeSlider(root, { min: .1, max: 1, step: .2, value: [.87, .12], label: 'Budget' });
    expect(instance.value).toEqual([.1, .9]);
    expect(inputs.map((input) => input.value)).toEqual(['0.1', '0.9']);
    expect(inputs[0].min).toBe('0.1');
    expect(inputs[0].step).toBe('0.2');
    inputs[0].value = '.9';
    fireEvent.input(inputs[0]);
    inputs[1].value = '.3';
    fireEvent.input(inputs[1]);
    expect(instance.value).toEqual([.9, .9]);
    instance.setValue([Number.NaN, 1]);
    expect(instance.value).toEqual([.9, .9]);
    const exposed = instance.value as number[];
    exposed[0] = -100;
    expect(instance.value).toEqual([.9, .9]);
    instance.destroy();
  });

  test('input updates the display immediately and change commits once using the last committed value', () => {
    const { root, inputs: [input] } = slider();
    const onInput = vi.fn();
    const onChange = vi.fn();
    const commits: unknown[] = [];
    root.addEventListener('mk:change', (event) => commits.push((event as CustomEvent).detail));
    const instance = createRangeSlider(root, { min: 0, max: 10, value: 2, onInput, onChange, formatValue: (n) => `$${n}` });
    input.value = '6';
    fireEvent.input(input);
    expect(instance.value).toBe(6);
    expect(root.querySelector('output')!.textContent).toBe('$6');
    expect(input.getAttribute('aria-valuetext')).toBe('$6');
    expect(onInput).toHaveBeenCalledExactlyOnceWith(6);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input);
    fireEvent.change(input);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(6);
    expect(commits).toEqual([{ value: 6, previous: 2 }]);
    instance.setValue(7, false);
    expect(instance.value).toBe(7);
    expect(onChange).toHaveBeenCalledTimes(1);
    instance.destroy();
  });

  test('form reset silently restores authored defaults and respects a canceled reset', async () => {
    const { root, inputs: [input], form } = slider();
    const onChange = vi.fn();
    const instance = createRangeSlider(root, { min: 0, max: 10, value: 5, onChange });
    instance.setValue(9, false);
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(instance.value).toBe(2);
    expect(root.querySelector('output')!.textContent).toBe('2');
    expect(onChange).not.toHaveBeenCalled();
    instance.setValue(7, false);
    form.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(input.value).toBe('7');
    expect(instance.value).toBe(7);
    instance.destroy();
  });

  test('disabled inputs ignore user events; destroy restores values, styles, attributes and output', () => {
    const { root, inputs: [input] } = slider();
    input.value = '4';
    const before = root.outerHTML;
    const onChange = vi.fn();
    const instance = createRangeSlider(root, { min: 1, max: 9, disabled: true, name: 'price', value: 5, onChange });
    expect(input.disabled).toBe(true);
    input.value = '8';
    fireEvent.input(input);
    fireEvent.change(input);
    expect(instance.value).toBe(5);
    expect(input.value).toBe('5');
    instance.destroy();
    instance.destroy();
    expect(root.outerHTML).toBe(before);
    expect(input.value).toBe('4');
    input.value = '8';
    fireEvent.change(input);
    instance.setValue(1);
    expect(input.value).toBe('8');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('React preserves uncontrolled edits during unrelated rerenders and new bounds', () => {
    const view = render(createElement(RangeSlider, { min: 0, max: 10, defaultValue: 2, label: 'Volume' }));
    const input = view.getByRole('slider') as HTMLInputElement;
    input.value = '7';
    fireEvent.input(input);
    view.rerender(createElement(RangeSlider, { min: 0, max: 20, label: 'New volume', className: 'updated' }));
    expect(input.value).toBe('7');
    view.rerender(createElement(RangeSlider, { min: 0, max: 5, label: 'New volume' }));
    expect(input.value).toBe('5');
  });

  test('React updates controlled interval bounds and callback without duplicate handlers', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const view = render(createElement(RangeSlider, { min: 0, max: 10, value: [2, 8], onChange: first, name: 'budget' }));
    const inputs = view.getAllByRole('slider') as HTMLInputElement[];
    expect(inputs.map((input) => input.name)).toEqual(['budget[0]', 'budget[1]']);
    inputs[0].value = '4';
    fireEvent.input(inputs[0]);
    fireEvent.change(inputs[0]);
    expect(first).toHaveBeenCalledExactlyOnceWith([4, 8]);
    view.rerender(createElement(RangeSlider, { min: 0, max: 6, value: [1, 5], onChange: latest }));
    expect(inputs.map((input) => input.value)).toEqual(['1', '5']);
    inputs[1].value = '6';
    fireEvent.change(inputs[1]);
    expect(latest).toHaveBeenCalledExactlyOnceWith([1, 6]);
    expect(first).toHaveBeenCalledTimes(1);
    view.unmount();
    fireEvent.change(inputs[1]);
    expect(latest).toHaveBeenCalledTimes(1);
  });
});

describe('skeleton', () => {
  test('hides real content only while loading and marks placeholder as decorative', () => {
    const root = mount('<div class="mk-skeleton"><div data-mk-skeleton-placeholder><span>Decorative</span></div><article data-mk-skeleton-content>Loaded content</article></div>').firstElementChild as HTMLElement;
    const before = root.outerHTML;
    const content = root.querySelector<HTMLElement>('article')!;
    const placeholder = root.querySelector<HTMLElement>('[data-mk-skeleton-placeholder]')!;
    const instance = createSkeleton(root, { label: 'Loading profile', shape: 'card', animation: 'shimmer' });
    expect(instance.loading).toBe(true);
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
    expect(content.hidden).toBe(true);
    instance.setLoading(false);
    expect(root.getAttribute('aria-busy')).toBe('false');
    expect(content.hidden).toBe(false);
    expect(placeholder.hidden).toBe(true);
    instance.destroy();
    instance.setLoading(true);
    expect(root.outerHTML).toBe(before);
  });

  test('preserves authored hidden content and removes generated empty-root placeholder on destroy', () => {
    const root = mount('<div><p data-mk-skeleton-content hidden>Private</p></div>').firstElementChild as HTMLElement;
    const before = root.outerHTML;
    const instance = createSkeleton(root, { loading: false, shape: 'avatar', animation: 'none' });
    expect(root.querySelector<HTMLElement>('p')!.hidden).toBe(true);
    expect(root.querySelector('[data-mk-skeleton-placeholder]')).not.toBeNull();
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React reveals current children and updates loading without moving React-owned nodes', () => {
    const view = render(createElement(Skeleton, { loading: true, shape: 'card' }, createElement('button', null, 'Open profile')));
    const button = view.getByText('Open profile');
    expect(view.queryByRole('button')).toBeNull();
    view.rerender(createElement(Skeleton, { loading: false, shape: 'card' }, createElement('button', null, 'Open profile')));
    expect(view.getByRole('button')).toBe(button);
    view.rerender(createElement(Skeleton, { loading: true, animation: 'none' }, createElement('button', null, 'Updated profile')));
    expect(view.queryByRole('button')).toBeNull();
    expect(view.getByText('Updated profile')).toBe(button);
    view.unmount();
  });
});

test('all three factories accept null roots and expose safe inert instances', () => {
  const progress = createProgress(null);
  const range = createRangeSlider(null);
  const skeleton = createSkeleton(null);
  progress.setValue(null);
  range.setValue([1, 2]);
  skeleton.setLoading(false);
  expect(() => { progress.destroy(); range.destroy(); skeleton.destroy(); }).not.toThrow();
});

describe('range slider motion', () => {
  test('draws its own thumbs and glides to programmatic values while the input updates at once', async () => {
    const { root, inputs: [input] } = slider();
    const instance = createRangeSlider(root, { min: 0, max: 10, value: 2 });
    expect(root.querySelectorAll('[data-mk-range-visual] [data-mk-part="thumb"]').length).toBe(1);
    expect(root.querySelector('[data-mk-range-visual]')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.style.getPropertyValue('--mk-range-end')).toBe('0.2000');
    instance.setValue(8, false);
    expect(input.value).toBe('8');
    expect(root.querySelector('[data-mk-part="bubble"]')!.textContent).toBe('8');
    expect(root.style.getPropertyValue('--mk-range-end')).toBe('0.2000');
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(Number(root.style.getPropertyValue('--mk-range-end'))).toBeGreaterThan(0.2);
    fireEvent.pointerDown(input);
    expect(root.querySelector('[data-mk-part="thumb"]')!.hasAttribute('data-mk-active')).toBe(true);
    fireEvent.pointerUp(window);
    expect(root.querySelector('[data-mk-part="thumb"]')!.hasAttribute('data-mk-active')).toBe(false);
    instance.destroy();
    expect(root.querySelector('[data-mk-range-visual]')).toBeNull();
  });
});

describe('range slider regressions', () => {
  test('an authored value clamped by the default 0–100 range survives the new bounds', () => {
    const root = mount('<div><input data-mk-range-input type="range" value="40"><input data-mk-range-input type="range" value="500"><output data-mk-range-output></output></div>').firstElementChild as HTMLElement;
    const instance = createRangeSlider(root, { min: 0, max: 500, step: 10 });
    expect(instance.value).toEqual([40, 500]);
    expect(root.querySelector('output')!.textContent).toBe('40 – 500');
    instance.destroy();
  });

  test('a controlled parent echoing each input still receives the committed change', () => {
    const onChange = vi.fn();
    const Echo = () => {
      const [value, setValue] = useState<[number, number]>([2, 8]);
      return createElement(RangeSlider, { min: 0, max: 10, value, onInput: (next) => setValue(next as [number, number]), onChange });
    };
    const view = render(createElement(Echo));
    const [first] = view.getAllByRole('slider') as HTMLInputElement[];
    act(() => {
      first!.value = '5';
      fireEvent.input(first!);
    });
    fireEvent.change(first!);
    expect(onChange).toHaveBeenCalledExactlyOnceWith([5, 8]);
    view.unmount();
  });
});
