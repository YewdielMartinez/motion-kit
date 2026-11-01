import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createWheelPicker } from '../../src/components/wheel-picker/engine';
import { WheelPicker } from '../../src/components/wheel-picker/react';
import { defineWheelPicker, type MkWheelPickerElement } from '../../src/components/wheel-picker/element';
import { media } from '../setup';

afterEach(() => { cleanup(); document.body.replaceChildren(); vi.useRealTimers(); media.reduced = false; });
const items = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta', disabled: true }, { value: 'c', label: 'Charlie' }, { value: 'd', label: 'Delta' }];
function host() { const root = document.createElement('div'); document.body.append(root); return root; }

test('wheel projects rows onto a cylinder with curved Y positions and real Z depth', () => {
  media.reduced = false;
  const root = host();
  const instance = createWheelPicker(root, { items: ['0', '1', '2', '3', '4', '5', '6', '7', '8'], value: '4' });
  const option = (index: number) => root.querySelector<HTMLElement>(`[data-mk-wheel-option="${index}"]`)!;
  expect(option(4).style.transform).toContain('translate3d(0, 0.000px, 0.000px)');
  // Five 44px rows: the radius is half the frame, so each row turns 2/5 rad.
  expect(option(3).style.transform).toMatch(/translate3d\(0, [\d.]+px, -[\d.]+px\) rotateX\(22\.918deg\)/);
  expect(Number(option(1).style.opacity)).toBeLessThan(Number(option(3).style.opacity));
  expect(option(1).style.visibility).toBe('');
  expect(option(0).style.visibility).toBe('hidden');
  instance.destroy();
});

test('custom element retains live selection and imperative items when presentation or connection changes', () => {
  media.reduced = true; defineWheelPicker();
  const element = document.createElement('mk-wheel-picker') as MkWheelPickerElement;
  element.setAttribute('items', '["15","25","50"]'); element.setAttribute('value', '25'); document.body.append(element);
  element.setValue('50'); element.setAttribute('disabled', ''); expect(element.value).toBe('50');
  element.setAttribute('disabled', 'false'); expect(element.value).toBe('50');
  element.setItems(['60','75']); element.setValue('75'); element.setAttribute('label','Minutes');
  expect(element.value).toBe('75');
  element.remove(); document.body.append(element); expect(element.value).toBe('75');
  expect(element.querySelectorAll('[role="option"]')).toHaveLength(2);
  element.remove();
});

test('wheel keyboard skips disabled options and updates the form value with one change event', () => {
  media.reduced = true;
  const root = host(), change = vi.fn();
  const instance = createWheelPicker(root, { items, value: 'a', name: 'choice', label: 'Choice', onChange: change });
  const wheel = root.querySelector('[role="listbox"]')!;
  fireEvent.keyDown(wheel, { key: 'ArrowDown' });
  expect(instance.value).toBe('c'); expect(change).toHaveBeenCalledExactlyOnceWith('c');
  expect(root.querySelector<HTMLInputElement>('input[name="choice"]')?.value).toBe('c');
  expect(root.querySelector('[aria-selected="true"]')?.textContent).toBe('Charlie');
  fireEvent.keyDown(wheel, { key: 'Home' }); expect(instance.value).toBe('a');
  fireEvent.keyDown(wheel, { key: 'End' }); expect(instance.value).toBe('d');
  fireEvent.keyDown(wheel, { key: 'A' }); expect(instance.value).toBe('a');
});

test('native scrolling previews rows and commits once after settling', () => {
  vi.useFakeTimers(); media.reduced = true;
  const root = host(), input = vi.fn(), change = vi.fn();
  const instance = createWheelPicker(root, { items, onInput: input, onChange: change });
  const wheel = root.querySelector<HTMLElement>('[role="listbox"]')!;
  wheel.scrollTop = 132; fireEvent.scroll(wheel);
  expect(instance.value).toBe('d'); expect(input).toHaveBeenCalledWith('d'); expect(change).not.toHaveBeenCalled();
  vi.advanceTimersByTime(120); expect(change).toHaveBeenCalledExactlyOnceWith('d');
  instance.setValue('c'); fireEvent.scroll(wheel); vi.advanceTimersByTime(120);
  expect(change).toHaveBeenCalledTimes(1);
});

test('items are text, duplicate values are ignored, updates keep selection or choose an enabled fallback', () => {
  media.reduced = true; const root = host();
  const instance = createWheelPicker(root, { items: [{ value: 'x', label: '<img src=x>' }, { value: 'x', label: 'Duplicate' }, 'y'] });
  expect(root.querySelectorAll('[role="option"]')).toHaveLength(2); expect(root.querySelector('img')).toBeNull();
  instance.setValue('y'); instance.setItems(['z', 'y']); expect(instance.value).toBe('y');
  instance.setItems(['z']); expect(instance.value).toBe('z');
  instance.setItems([]); expect(instance.value).toBe(''); expect(root.querySelector('[data-mk-wheel-empty]')?.textContent).toBe('Sin opciones');
});

test('disabled and all-disabled pickers do not select; destroy restores authored markup and style', () => {
  const root = host(); root.innerHTML = '<p>Authored</p>'; root.style.color = 'red'; const before = root.outerHTML;
  const instance = createWheelPicker(root, { items, disabled: true });
  fireEvent.keyDown(root.querySelector('[role="listbox"]')!, { key: 'End' }); expect(instance.value).toBe('a');
  instance.destroy(); instance.destroy(); expect(root.outerHTML).toBe(before);
  const empty = createWheelPicker(root, { items: [{ value: 'a', label: 'A', disabled: true }] });
  expect(empty.value).toBe(''); empty.destroy();
  expect(createWheelPicker(null).value).toBe('');
});

test('form reset restores the initial option or a valid replacement after data changes', async () => {
  media.reduced = true;
  const form = document.createElement('form'), root = document.createElement('div'); form.append(root); document.body.append(form);
  const instance = createWheelPicker(root, { items, value: 'a', name: 'wheel' }); instance.setValue('d');
  form.reset(); await Promise.resolve(); expect(instance.value).toBe('a');
  instance.setItems(['x', 'y']); instance.setValue('y'); form.reset(); await Promise.resolve();
  expect(instance.value).toBe('x'); expect(new FormData(form).get('wheel')).toBe('x');
});

test('React pushes changed items and controlled values without replacing the listbox', () => {
  media.reduced = true;
  const view = render(<WheelPicker items={items} value="a" label="Choice" />); const wheel = view.getByRole('listbox');
  view.rerender(<WheelPicker items={[...items, 'e']} value="e" label="Choice" />);
  expect(view.getByRole('listbox')).toBe(wheel); expect(view.getByRole('option', { selected: true }).textContent).toBe('e');
});

test('a controlled parent can reject a requested value without leaving the form at the rejected option', () => {
  media.reduced = true; const change = vi.fn();
  const view = render(<WheelPicker items={items} value="a" name="choice" onChange={change} />);
  fireEvent.keyDown(view.getByRole('listbox'), { key: 'End' });
  expect(change).toHaveBeenCalledExactlyOnceWith('d');
  expect(view.getByRole('option', { selected: true }).textContent).toBe('Alpha');
  expect(view.container.querySelector<HTMLInputElement>('input[name="choice"]')?.value).toBe('a');
});

test('swapping instance refs preserves the live wheel and clears the old reference', () => {
  const first = { current: null as ReturnType<typeof createWheelPicker> | null }, second = { current: null as ReturnType<typeof createWheelPicker> | null };
  const view = render(<WheelPicker items={items} instanceRef={first} />); const live = first.current;
  view.rerender(<WheelPicker items={items} instanceRef={second} />);
  expect(first.current).toBeNull(); expect(second.current).toBe(live);
  view.unmount(); expect(second.current).toBeNull();
});

test('custom element reads JSON, updates value in place and tears down on disconnect', () => {
  media.reduced = true; defineWheelPicker();
  const element = document.createElement('mk-wheel-picker') as MkWheelPickerElement; element.setAttribute('items', '["a","b","c"]'); element.setAttribute('value', 'b'); document.body.append(element);
  const wheel = element.querySelector('[role="listbox"]'); expect(element.value).toBe('b');
  element.setAttribute('value', 'c'); expect(element.querySelector('[role="listbox"]')).toBe(wheel); expect(element.value).toBe('c');
  element.remove(); expect(element.instance).toBeNull();
});
