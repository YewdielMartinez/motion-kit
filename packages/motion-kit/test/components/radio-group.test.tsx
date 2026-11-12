import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { media } from '../setup';
import * as radioEngine from '../../src/components/radio-group/engine';
import { createRadioGroup, type RadioGroupInstance } from '../../src/components/radio-group/engine';
import { gsap } from '../../src/core/gsap';
import { RadioGroup } from '../../src/components/radio-group/react';
import { defineRadioGroup, type MkRadioGroupElement } from '../../src/components/radio-group/element';

vi.mock('../../src/components/radio-group/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/radio-group/engine')>();
  return { ...actual, createRadioGroup: vi.fn(actual.createRadioGroup) };
});
const factory = vi.mocked(radioEngine.createRadioGroup);

const items = [{ value: 'week', label: 'Semanal', description: 'Cada semana' }, { value: 'month', label: 'Mensual' }, { value: 'year', label: 'Anual', disabled: true }];
const instances: RadioGroupInstance[] = [];
const make = (options = {}) => {
  const form = document.createElement('form'); const root = document.createElement('div'); form.append(root); document.body.append(form);
  const instance = createRadioGroup(root, { items, name: 'cycle', ...options }); instances.push(instance);
  return { form, root, instance, inputs: [...root.querySelectorAll<HTMLInputElement>('input')] };
};
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); vi.useRealTimers(); media.reduced = false; });

test('native radios provide required validation, single selection, labels and form data', () => {
  const onChange = vi.fn(); const { inputs, form, instance } = make({ required: true, onChange });
  expect(form.checkValidity()).toBe(false);
  fireEvent.click(inputs[1]!);
  expect(instance.value).toBe('month'); expect(onChange).toHaveBeenLastCalledWith('month');
  expect(inputs.filter((input) => input.checked)).toHaveLength(1);
  expect(form.checkValidity()).toBe(true); expect(new FormData(form).get('cycle')).toBe('month');
  expect(inputs[0]!.labels?.[0]?.textContent).toContain('Semanal');
  fireEvent.click(inputs[2]!); expect(instance.value).toBe('month');
  instance.setValue(null); expect(new FormData(form).has('cycle')).toBe(false);
});
test('unknown values clear, duplicate items are removed, empty groups are explained', () => {
  const { instance, inputs } = make({ items: [...items, items[0]], value: 'week' });
  expect(inputs).toHaveLength(3); instance.setValue('missing'); expect(instance.value).toBeNull();
  const empty = make({ items: [] }); expect(empty.root.textContent).toContain('No hay opciones');
});
test('cancelled reset keeps the selected radio; normal reset returns the baseline after reconfiguration', () => {
  vi.useFakeTimers(); const { instance, form } = make({ value: 'month', defaultValue: 'week' });
  const cancel = (event: Event) => event.preventDefault(); form.addEventListener('reset', cancel);
  form.reset(); vi.runAllTimers(); expect(instance.value).toBe('month');
  form.removeEventListener('reset', cancel); form.reset(); vi.runAllTimers(); expect(instance.value).toBe('week');
});
test('disabled fields stay out of forms; validation errors connect to the inputs', () => {
  const { root, inputs, form } = make({ disabled: true, value: 'week', error: 'Elige otro periodo' });
  expect(new FormData(form).has('cycle')).toBe(false);
  expect(inputs.every((input) => input.disabled)).toBe(true);
  expect(inputs[0]!.getAttribute('aria-invalid')).toBe('true');
  expect(root.querySelector('[role=radiogroup]')!.getAttribute('aria-describedby')).toBeTruthy();
});
test('live attributes retain imperative state, including disabled=false and value removal', () => {
  defineRadioGroup();
  const el = document.createElement('mk-radio-group') as MkRadioGroupElement;
  el.setAttribute('items', JSON.stringify(items)); el.setAttribute('value', 'week'); document.body.append(el);
  el.setValue('month'); el.setAttribute('variant', 'card'); el.setAttribute('disabled', 'false');
  expect(el.value).toBe('month'); expect(el.querySelector<HTMLInputElement>('input')!.disabled).toBe(false);
  el.removeAttribute('value'); expect(el.value).toBe('week'); el.remove();
  el.setAttribute('value', 'month'); document.body.append(el); expect(el.value).toBe('month'); el.remove();
});
test('normal-motion destroy is exact and idempotent', () => {
  media.reduced = false; const root = document.createElement('div'); root.innerHTML = '<p>Conservado</p>';
  document.body.append(root); const before = root.outerHTML;
  const instance = createRadioGroup(root, { items }); instance.setValue('month'); instance.destroy(); instance.destroy();
  expect(root.outerHTML).toBe(before);
});
test('React controlled rejection, null clearing, uncontrolled preservation and ref swapping', async () => {
  const first = createRef<RadioGroupInstance>(); const second = createRef<RadioGroupInstance>();
  const { container, rerender } = render(<RadioGroup items={items} value="week" instanceRef={first} />);
  await act(async () => { fireEvent.click(container.querySelectorAll('input')[1]!); });
  expect(first.current?.value).toBe('week');
  rerender(<RadioGroup items={items} value={null} instanceRef={second} />);
  expect(first.current).toBeNull(); expect(second.current?.value).toBeNull();
  rerender(<RadioGroup items={items} variant="list" instanceRef={second} />);
  fireEvent.click(container.querySelectorAll('input')[1]!);
  rerender(<RadioGroup items={items} variant="card" instanceRef={second} />);
  expect(second.current?.value).toBe('month');
});
test('React form reset preserves the latest controlled selection', () => {
  vi.useFakeTimers(); const { container, rerender } = render(<form><RadioGroup items={items} value="week" /></form>);
  rerender(<form><RadioGroup items={items} value="month" /></form>);
  container.querySelector('form')!.reset(); act(() => { vi.runAllTimers(); });
  expect(container.querySelectorAll('input')[1]!.checked).toBe(true);
});
test('React: a new items array with the same content keeps the engine (no rebuild, no entrance replay)', () => {
  const copy = () => items.map((item) => ({ ...item }));
  const { container, rerender } = render(<RadioGroup items={copy()} value="week" />);
  const option = container.querySelector('label');
  factory.mockClear();
  rerender(<RadioGroup items={copy()} value="month" />);
  rerender(<RadioGroup items={copy()} value="month" />);
  expect(factory).not.toHaveBeenCalled();
  expect(container.querySelector('label')).toBe(option);
  expect(container.querySelectorAll('input')[1]!.checked).toBe(true);
});
test('React: changed content rebuilds once, keeps the value and skips the entrance', () => {
  media.reduced = false;
  const { container, rerender } = render(<RadioGroup items={items} defaultValue="month" />);
  expect(gsap.getTweensOf(container.querySelectorAll('label')).length).toBeGreaterThan(0);
  factory.mockClear();
  rerender(<RadioGroup items={[...items, { value: 'day', label: 'Diario' }]} defaultValue="month" />);
  expect(factory).toHaveBeenCalledTimes(1);
  expect(factory.mock.calls[0]![1]).toMatchObject({ entrance: false });
  expect(container.querySelectorAll('input')).toHaveLength(4);
  expect(gsap.getTweensOf(container.querySelectorAll('label')).length).toBe(0);
  expect(container.querySelectorAll('input')[1]!.checked).toBe(true);
});
test('engine: entrance=false shows the options at rest; the default still blurs them in', () => {
  media.reduced = false;
  const quiet = make({ entrance: false }); const loud = make();
  expect(gsap.getTweensOf(quiet.root.querySelectorAll('label'))).toHaveLength(0);
  expect(gsap.getTweensOf(loud.root.querySelectorAll('label')).length).toBeGreaterThan(0);
});
test('element: re-serialised identical items keep the instance; real changes rebuild without the entrance', () => {
  media.reduced = false; defineRadioGroup();
  const el = document.createElement('mk-radio-group') as MkRadioGroupElement;
  el.setAttribute('items', JSON.stringify(items)); document.body.append(el);
  const instance = el.instance;
  el.setAttribute('items', JSON.stringify(items, null, 2));
  expect(el.instance).toBe(instance);
  el.setAttribute('items', JSON.stringify(items.slice(0, 2)));
  expect(el.instance).not.toBe(instance);
  expect(el.querySelectorAll('input')).toHaveLength(2);
  expect(gsap.getTweensOf(el.querySelectorAll('label'))).toHaveLength(0);
  el.remove();
});
