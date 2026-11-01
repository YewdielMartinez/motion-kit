import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { media } from '../setup';
import { createRatingScale, type RatingScaleInstance } from '../../src/components/rating-scale/engine';
import { RatingScale } from '../../src/components/rating-scale/react';
import { defineRatingScale, type MkRatingScaleElement } from '../../src/components/rating-scale/element';
const instances: RatingScaleInstance[] = [];
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); vi.useRealTimers(); media.reduced = false; });
const make = (options = {}) => {
  const form = document.createElement('form'); const root = document.createElement('div'); form.append(root); document.body.append(form);
  const instance = createRatingScale(root, { name: 'score', ...options }); instances.push(instance);
  return { form, root, instance, inputs: [...root.querySelectorAll<HTMLInputElement>('input')] };
};
test('NPS includes zero, emits numbers and submits a real radio value', () => {
  const onChange = vi.fn(); const { root, form, inputs, instance } = make({ onChange, required: true });
  const event = vi.fn(); root.addEventListener('mk:change', event);
  expect(inputs).toHaveLength(11); expect(instance.value).toBeNull(); expect(form.checkValidity()).toBe(false);
  fireEvent.click(inputs[0]!); expect(instance.value).toBe(0); expect(onChange).toHaveBeenCalledWith(0);
  expect((event.mock.calls[0]![0] as CustomEvent).detail.value).toBe(0);
  expect(new FormData(form).get('score')).toBe('0'); expect(form.checkValidity()).toBe(true);
});
test('sentiment has five named options and preserves numeric normalization', () => {
  const { inputs, root, instance } = make({ variant: 'sentiment', value: 4 });
  expect(inputs).toHaveLength(5); expect(inputs[3]!.labels?.[0]?.textContent).toContain('Bien');
  expect(root.textContent).toContain('Bien'); instance.setValue(100); expect(instance.value).toBe(5);
  instance.setValue(null); expect(inputs.every((input) => !input.checked)).toBe(true);
});
test('cancelled resets and destroyed queued resets leave state alone', () => {
  vi.useFakeTimers(); const { instance, form } = make({ value: 4 }); instance.setValue(9);
  const cancel = (e: Event) => e.preventDefault(); form.addEventListener('reset', cancel); form.reset(); vi.runAllTimers(); expect(instance.value).toBe(9);
  form.removeEventListener('reset', cancel); form.reset(); vi.runAllTimers(); expect(instance.value).toBe(4);
  instance.setValue(7); form.reset(); instance.destroy(); vi.runAllTimers(); expect(instance.value).toBe(7);
});
test('custom elements keep imperative values across live attribute changes', () => {
  defineRatingScale(); const element = document.createElement('mk-rating-scale') as MkRatingScaleElement;
  element.setAttribute('value', '4'); document.body.append(element); element.setValue(8);
  element.setAttribute('disabled', 'false'); expect(element.value).toBe(8);
  expect(element.querySelector<HTMLInputElement>('input')!.disabled).toBe(false); element.remove();
  element.setAttribute('value', '6'); document.body.append(element); expect(element.value).toBe(6); element.remove();
});
test('React controlled zero rejects edits even when there is no rerender', async () => {
  const onChange = vi.fn(); const { container, rerender } = render(<RatingScale value={0} onChange={onChange} />);
  await act(async () => { fireEvent.click(container.querySelectorAll('input')[8]!); });
  expect(container.querySelectorAll('input')[0]!.checked).toBe(true); expect(onChange).toHaveBeenCalledWith(8);
  rerender(<RatingScale value={null} onChange={onChange} />);
  expect([...container.querySelectorAll('input')].some((input) => input.checked)).toBe(false);
});
test('React form reset preserves a controlled zero instead of the original baseline', () => {
  vi.useFakeTimers(); const { container, rerender } = render(<form><RatingScale value={8} /></form>);
  rerender(<form><RatingScale value={0} /></form>);
  container.querySelector('form')!.reset(); act(() => { vi.runAllTimers(); });
  expect(container.querySelectorAll('input')[0]!.checked).toBe(true);
});
test('numbers fill up to the answer; faces never fill', () => {
  const { root, inputs } = make();
  fireEvent.click(inputs[7]!);
  const options = [...root.querySelectorAll('[data-mk-rating-scale-option]')];
  expect(options.filter((option) => option.hasAttribute('data-mk-in-range'))).toEqual(options.slice(0, 7));
  fireEvent.click(inputs[2]!);
  expect(root.querySelectorAll('[data-mk-in-range]')).toHaveLength(2);
  const faces = make({ variant: 'sentiment' });
  fireEvent.click(faces.inputs[4]!);
  expect(faces.root.querySelector('[data-mk-in-range]')).toBeNull();
});
