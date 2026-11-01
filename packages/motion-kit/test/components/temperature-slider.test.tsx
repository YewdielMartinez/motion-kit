import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef, useState } from 'react';
import { media } from '../setup';
import { createTemperatureSlider, type TemperatureSliderInstance } from '../../src/components/temperature-slider/engine';
import { TemperatureSlider } from '../../src/components/temperature-slider/react';
import { defineTemperatureSlider, type MkTemperatureSliderElement } from '../../src/components/temperature-slider/element';

const instances: TemperatureSliderInstance[] = [];
const make = (options = {}) => {
  const form = document.createElement('form');
  const root = document.createElement('div'); root.className = 'mk-temperature-slider';
  form.append(root); document.body.append(form);
  const instance = createTemperatureSlider(root, { min: 0, max: 100, value: 20, name: 'level', unit: 'C', ...options });
  instances.push(instance);
  return { root, form, instance, input: root.querySelector<HTMLInputElement>('input[type=range]')! };
};
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); vi.useRealTimers(); media.reduced = false; });

describe('temperature-slider', () => {
  test('onInput-controlled updates retain a single native commit notification', async () => {
    const changed = vi.fn();
    function Controlled() { const [value, setValue] = useState(20); return <TemperatureSlider min={0} max={100} value={value} onInput={setValue} onChange={changed} />; }
    const { container } = render(<Controlled />); const input = container.querySelector('input')!;
    await act(async () => { fireEvent.input(input, { target: { value: '75' } }); });
    await act(async () => { fireEvent.change(input); fireEvent.change(input); });
    expect(changed).toHaveBeenCalledExactlyOnceWith(75);
  });
  test('a non-divisible max snaps to the final native-valid step for state and forms', () => {
    const { instance, input, form } = make({ min: 0, max: 10, step: 4 });
    instance.setValue(100);
    expect(instance.value).toBe(8); expect(input.value).toBe('8'); expect(input.validity.stepMismatch).toBe(false);
    expect(new FormData(form).get('level')).toBe('8');
  });
  test('React form reset keeps the latest controlled prop', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<form><TemperatureSlider value={20} min={0} max={100} /></form>);
    rerender(<form><TemperatureSlider value={60} min={0} max={100} /></form>);
    container.querySelector('form')!.reset(); act(() => { vi.advanceTimersByTime(1); });
    expect(container.querySelector('input')!.value).toBe('60');
  });
  test('React can commit controlled values through onChange without an onInput handler', async () => {
    const changed = vi.fn();
    function Controlled() { const [value, setValue] = useState(20); return <TemperatureSlider min={0} max={100} value={value} onChange={(next) => { changed(next); setValue(next); }} />; }
    const { container } = render(<Controlled />); const input = container.querySelector('input')!;
    await act(async () => { fireEvent.input(input, { target: { value: '75' } }); });
    expect(input.value).toBe('75');
    await act(async () => { fireEvent.change(input); });
    expect(changed).toHaveBeenCalledWith(75); expect(input.value).toBe('75');
  });
  test('submits a native range; input paints and reports synchronously, change commits once', () => {
    const onInput = vi.fn(); const onChange = vi.fn();
    const { input, root, form, instance } = make({ onInput, onChange });
    expect(input.labels?.[0]?.textContent).toBeTruthy();
    expect(new FormData(form).get('level')).toBe('20');
    fireEvent.input(input, { target: { value: '73' } });
    expect(instance.value).toBe(73);
    expect(onInput).toHaveBeenLastCalledWith(73);
    expect(root.querySelector('output')?.textContent).toContain('73');
    fireEvent.change(input); fireEvent.change(input);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(new FormData(form).get('level')).toBe('73');
  });
  test('normalizes step and bounds, ignores nonfinite writes, and preserves error semantics', () => {
    const { input, instance } = make({ step: 2.5, error: 'Revisa el nivel' });
    instance.setValue(47.9); expect(instance.value).toBe(47.5);
    instance.setValue(Infinity); expect(instance.value).toBe(47.5);
    instance.setValue(200); expect(instance.value).toBe(100);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe('Revisa el nivel');
  });
  test('disabled range cannot emit and is excluded from form data', () => {
    const onInput = vi.fn();
    const { form, input, instance } = make({ disabled: true, onInput });
    fireEvent.input(input, { target: { value: '80' } }); fireEvent.change(input);
    expect(instance.value).toBe(20); expect(onInput).not.toHaveBeenCalled();
    expect(new FormData(form).has('level')).toBe(false);
  });
  test('reset respects cancellation and disposal clears the queued reset', () => {
    vi.useFakeTimers();
    const { form, instance } = make();
    instance.setValue(90);
    const cancel = (event: Event) => event.preventDefault();
    form.addEventListener('reset', cancel); form.reset(); vi.runAllTimers();
    expect(instance.value).toBe(90);
    form.removeEventListener('reset', cancel); form.reset(); vi.runAllTimers();
    expect(instance.value).toBe(20);
    instance.setValue(80); form.reset(); instance.destroy(); vi.runAllTimers();
    expect(instance.value).toBe(80);
  });
  test('destroy restores the host under normal motion, even during rapid value changes', () => {
    media.reduced = false;
    const root = document.createElement('div'); root.setAttribute('style', 'width: 80%'); document.body.append(root);
    const before = root.outerHTML;
    const instance = createTemperatureSlider(root, { value: 30, min: 0, max: 100 });
    instance.setValue(80); instance.setValue(40); instance.destroy(); instance.destroy();
    expect(root.outerHTML).toBe(before);
  });
  test('live attributes preserve imperative value and parse disabled=false', () => {
    defineTemperatureSlider();
    const element = document.createElement('mk-temperature-slider') as MkTemperatureSliderElement;
    element.setAttribute('min', '0'); element.setAttribute('max', '100'); element.setAttribute('value', '30');
    document.body.append(element);
    element.setValue(65); element.setAttribute('unit', 'F');
    expect(element.value).toBe(65);
    element.setAttribute('disabled', 'false');
    expect(element.querySelector<HTMLInputElement>('input')!.disabled).toBe(false);
    element.setAttribute('value', '41'); expect(element.value).toBe(41);
    element.reset(); expect(element.value).toBe(30);
    element.remove();
    element.setAttribute('value', '49'); document.body.append(element);
    expect(element.value).toBe(49); element.remove();
  });
  test('React retains uncontrolled edits across options changes and swaps instanceRef', () => {
    const first = createRef<TemperatureSliderInstance>(); const second = createRef<TemperatureSliderInstance>();
    const { container, rerender } = render(<TemperatureSlider min={0} max={100} defaultValue={20} label="A" instanceRef={first} />);
    fireEvent.input(container.querySelector('input')!, { target: { value: '66' } });
    rerender(<TemperatureSlider min={0} max={100} defaultValue={20} label="B" instanceRef={second} />);
    expect(first.current).toBeNull(); expect(second.current?.value).toBe(66);
    second.current?.reset(); expect(second.current?.value).toBe(20);
  });
  test('React rejects an edit when the controlled value is unchanged and filters engine-owned DOM props', async () => {
    const onInput = vi.fn();
    const { container } = render(<TemperatureSlider {...({ children: 'foreign', dangerouslySetInnerHTML: { __html: '<b>bad</b>' } } as {})} min={0} max={100} value={20} onInput={onInput} />);
    await act(async () => { fireEvent.input(container.querySelector('input')!, { target: { value: '90' } }); });
    expect(container.querySelector<HTMLInputElement>('input')!.value).toBe('20');
    expect(onInput).toHaveBeenCalledWith(90);
    expect(container.textContent).not.toContain('foreign'); expect(container.querySelector('b')).toBeNull();
  });
  test('programmatic changes keep the value final at once while the thumb glides', () => {
    media.reduced = false;
    const { root, instance, input } = make({ min: 16, max: 30, value: 18 });
    instance.setValue(26);
    expect(instance.value).toBe(26); expect(input.value).toBe('26');
    const ratio = Number(root.style.getPropertyValue('--mk-temperature-ratio'));
    expect(ratio).toBeLessThan((26 - 16) / 14);
  });
  test('setUnit converts in place: same input, new range, rolled ends', () => {
    const { root, instance, input } = make({ min: undefined, max: undefined, value: 22 });
    instance.setUnit('F');
    expect(instance.unit).toBe('F'); expect(instance.value).toBe(72);
    expect(root.querySelector('input[type=range]')).toBe(input);
    expect([input.min, input.max]).toEqual(['60', '86']);
    expect(root.querySelector('[data-mk-temperature-ends]')!.textContent).toBe('60°F86°F');
    instance.setUnit('C'); expect(instance.value).toBe(22);
  });
  test('the element and React switch units without remounting', () => {
    defineTemperatureSlider();
    const element = document.createElement('mk-temperature-slider') as MkTemperatureSliderElement;
    element.setAttribute('value', '22'); document.body.append(element);
    const input = element.querySelector('input');
    element.setUnit('F');
    expect(element.value).toBe(72); expect(element.getAttribute('unit')).toBe('F'); expect(element.querySelector('input')).toBe(input);
    element.remove();
    const { container, rerender } = render(<TemperatureSlider defaultValue={22} unit="C" />);
    const reactInput = container.querySelector('input');
    rerender(<TemperatureSlider defaultValue={22} unit="F" />);
    expect(container.querySelector('input')).toBe(reactInput); expect(reactInput!.value).toBe('72');
  });
});
