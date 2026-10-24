import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { mount } from '../helpers';
import { createQuantity } from '../../src/components/quantity/engine';
import { Quantity } from '../../src/components/quantity/react';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });

const markup = '<div class="mk-quantity"><button data-mk-quantity-decrease type="button">−</button><input data-mk-quantity-input type="number" value="2"><button data-mk-quantity-increase type="button">+</button></div>';
const controls = () => {
  const root = mount(markup).firstElementChild as HTMLElement;
  return { root, input: root.querySelector('input')!, decrease: root.querySelector<HTMLButtonElement>('[data-mk-quantity-decrease]')!, increase: root.querySelector<HTMLButtonElement>('[data-mk-quantity-increase]')! };
};

describe('quantity', () => {
  test('normalizes decimal steps relative to min, clamps limits and emits one change per new value', () => {
    const { root, input, decrease, increase } = controls();
    const onChange = vi.fn();
    const changes: unknown[] = [];
    root.addEventListener('mk:change', (event) => changes.push((event as CustomEvent).detail));
    const instance = createQuantity(root, { min: .5, max: 1.5, step: .25, value: .5, onChange });
    expect(decrease.disabled).toBe(true);
    increase.click();
    expect(input.value).toBe('0.75');
    instance.setValue(50);
    expect(instance.value).toBe(1.5);
    expect(increase.disabled).toBe(true);
    increase.click();
    instance.setValue(1.5);
    instance.setValue(Number.NaN);
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([.75, 1.5]);
    expect(changes).toEqual([{ value: .75, previous: .5 }, { value: 1.5, previous: .75 }]);
    instance.setValue(.99, false);
    expect(instance.value).toBe(1);
    expect(onChange).toHaveBeenCalledTimes(2);
    instance.destroy();
  });

  test('keeps typed valid zero, recovers from blank input and supports disabled controls', () => {
    const { root, input } = controls();
    input.value = '0';
    const instance = createQuantity(root, { min: -2, max: 2 });
    expect(instance.value).toBe(0);
    input.value = '';
    fireEvent.change(input);
    expect(input.value).toBe('0');
    input.value = '1';
    fireEvent.change(input);
    expect(instance.value).toBe(1);
    instance.destroy();
    const disabled = createQuantity(root, { disabled: true, value: 1 });
    expect(input.disabled).toBe(true);
    for (const button of root.querySelectorAll('button')) expect(button.disabled).toBe(true);
    root.querySelector('button')!.click();
    expect(disabled.value).toBe(1);
    disabled.destroy();
  });

  test('commits valid typed values while typing without rewriting the text; partial ones wait for change', () => {
    const { root, input, increase } = controls();
    const onChange = vi.fn();
    const instance = createQuantity(root, { min: 1, max: 9, onChange });
    input.value = '9';
    fireEvent.input(input);
    expect(instance.value).toBe(9);
    expect(increase.disabled).toBe(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(9);
    input.value = '';
    fireEvent.input(input);
    input.value = '42';
    fireEvent.input(input);
    expect(instance.value).toBe(9);
    expect(input.value).toBe('42');
    fireEvent.change(input);
    expect(input.value).toBe('9');
    input.value = '03';
    fireEvent.input(input);
    expect(instance.value).toBe(3);
    expect(input.value).toBe('03');
    fireEvent.blur(input);
    expect(input.value).toBe('3');
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([9, 3]);
    instance.destroy();
  });

  test('destroy restores live input value and all authored attributes, and removes handlers', () => {
    const { root, input, increase } = controls();
    input.value = '4';
    const before = root.outerHTML;
    const instance = createQuantity(root, { min: 2, max: 8, step: 2, value: 6 });
    increase.click();
    expect(instance.value).toBe(8);
    instance.destroy();
    instance.destroy();
    expect(root.outerHTML).toBe(before);
    expect(input.value).toBe('4');
    increase.click();
    instance.setValue(2);
    expect(input.value).toBe('4');
  });

  test('React accepts new bounds/value and uses the latest callback without duplicate listeners', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const view = render(createElement(Quantity, { min: 0, max: 5, value: 2, onChange: first }));
    fireEvent.click(view.getByRole('button', { name: 'Aumentar' }));
    expect(first).toHaveBeenCalledExactlyOnceWith(3);
    view.rerender(createElement(Quantity, { min: 0, max: 3, value: 1, onChange: latest }));
    expect((view.getByRole('spinbutton') as HTMLInputElement).value).toBe('1');
    fireEvent.click(view.getByRole('button', { name: 'Aumentar' }));
    expect(latest).toHaveBeenCalledExactlyOnceWith(2);
    expect(first).toHaveBeenCalledTimes(1);
  });

  test('React preserves an uncontrolled edited value across new bounds and clamps only when necessary', () => {
    const onChange = vi.fn();
    const view = render(createElement(Quantity, { min: 1, max: 5, onChange }));
    const input = view.getByRole('spinbutton') as HTMLInputElement;
    fireEvent.click(view.getByRole('button', { name: 'Aumentar' }));
    fireEvent.click(view.getByRole('button', { name: 'Aumentar' }));
    expect(input.value).toBe('3');
    view.rerender(createElement(Quantity, { min: 0, max: 8, onChange }));
    expect(input.value).toBe('3');
    view.rerender(createElement(Quantity, { min: 0, max: 2, onChange }));
    expect(input.value).toBe('2');
    view.rerender(createElement(Quantity, { min: 0, max: 2, value: 1, onChange }));
    expect(input.value).toBe('1');
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([2, 3]);
  });
});
