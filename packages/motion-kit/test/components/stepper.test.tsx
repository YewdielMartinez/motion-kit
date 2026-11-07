import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { media } from '../setup';
import { createStepper, type StepperInstance } from '../../src/components/stepper/engine';
import { Stepper } from '../../src/components/stepper/react';
import { defineStepper, type MkStepperElement } from '../../src/components/stepper/element';
const items = [{ label: 'Cuenta' }, { label: 'Perfil' }, { label: 'Pago', disabled: true }, { label: 'Listo' }];
const instances: StepperInstance[] = [];
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); vi.useRealTimers(); media.reduced = false; });
const make = (options = {}) => {
  const form = document.createElement('form'); const root = document.createElement('div'); form.append(root); document.body.append(form);
  const instance = createStepper(root, { items, name: 'step', ...options }); instances.push(instance);
  return { form, root, instance, buttons: [...root.querySelectorAll('button')] };
};
test('workflow navigation uses ordered buttons and one aria-current step without owning panels', () => {
  const onChange = vi.fn(); const { instance, root, buttons, form } = make({ onChange });
  expect(root.querySelector('ol')).toBeTruthy(); expect(buttons[0]!.getAttribute('aria-current')).toBe('step');
  fireEvent.click(buttons[1]!); expect(instance.value).toBe(1); expect(onChange).toHaveBeenCalledWith(1);
  expect(root.querySelectorAll('[aria-current=step]')).toHaveLength(1);
  expect(new FormData(form).get('step')).toBe('1'); expect(root.querySelector('[role=tabpanel]')).toBeNull();
  instance.next(); expect(instance.value).toBe(3); instance.previous(); expect(instance.value).toBe(1);
});
test('linear navigation unlocks the next step and disabled navigation cannot change state', () => {
  const { buttons, instance } = make({ linear: true }); expect(buttons[3]!.disabled).toBe(true);
  fireEvent.click(buttons[3]!); expect(instance.value).toBe(0);
  fireEvent.click(buttons[1]!); expect(instance.value).toBe(1);
  expect(buttons[3]!.disabled).toBe(false);
  const disabled = make({ disabled: true }); disabled.instance.next(); expect(disabled.instance.value).toBe(0);
});
test('reset is cancelable, normal reset restores baseline, and cleanup restores markup', () => {
  vi.useFakeTimers(); const { instance, form, root } = make({ value: 1 }); instance.setValue(3);
  const cancel = (event: Event) => event.preventDefault(); form.addEventListener('reset', cancel); form.reset(); vi.runAllTimers(); expect(instance.value).toBe(3);
  form.removeEventListener('reset', cancel); form.reset(); vi.runAllTimers(); expect(instance.value).toBe(1);
  instance.destroy(); expect(root.innerHTML).toBe('');
});
test('custom element changes variants without losing progress and disabled=false stays enabled', () => {
  defineStepper(); const el = document.createElement('mk-stepper') as MkStepperElement;
  el.setAttribute('items', JSON.stringify(items)); document.body.append(el); el.setValue(3);
  el.setAttribute('variant', 'dots'); el.setAttribute('disabled', 'false'); expect(el.value).toBe(3);
  expect(el.querySelector('button')!.disabled).toBe(false); el.reset(); expect(el.value).toBe(0); el.remove();
  el.setAttribute('value', '1'); document.body.append(el); expect(el.value).toBe(1); el.remove();
});
test('React rejects controlled edits and keeps uncontrolled progress when changing variants/ref', async () => {
  const first = createRef<StepperInstance>(); const second = createRef<StepperInstance>();
  const { container, rerender } = render(<Stepper items={items} value={0} instanceRef={first} />);
  await act(async () => { fireEvent.click(container.querySelectorAll('button')[1]!); }); expect(first.current?.value).toBe(0);
  rerender(<Stepper items={items} instanceRef={first} />); first.current?.next();
  rerender(<Stepper items={items} variant="compact" instanceRef={second} />);
  expect(first.current).toBeNull(); expect(second.current?.value).toBe(1);
});
test('React form reset keeps controlled progress', () => {
  vi.useFakeTimers(); const ref = createRef<StepperInstance>();
  const { container, rerender } = render(<form><Stepper items={items} value={0} instanceRef={ref} /></form>);
  rerender(<form><Stepper items={items} value={1} instanceRef={ref} /></form>);
  container.querySelector('form')!.reset(); act(() => { vi.runAllTimers(); });
  expect(ref.current?.value).toBe(1);
});
test('rejecting controlled linear navigation restores the previous visit boundary', async () => {
  const linearItems = [{ label: 'One' }, { label: 'Two' }, { label: 'Three' }];
  const { container } = render(<Stepper items={linearItems} value={0} linear />);
  await act(async () => { fireEvent.click(container.querySelectorAll('button')[1]!); });
  expect(container.querySelectorAll('button')[0]!.getAttribute('aria-current')).toBe('step');
  expect(container.querySelectorAll('button')[2]!.disabled).toBe(true);
});

test('readOnly is an indicator: plain steps with no buttons, tab stops or faded look; the value still moves', () => {
  const { root, instance } = make({ readOnly: true, items: [{ label: 'Cuenta' }, { label: 'Perfil' }, { label: 'Listo' }] });
  expect(root.querySelectorAll('button')).toHaveLength(0);
  expect(root.hasAttribute('data-mk-read-only')).toBe(true);
  const steps = [...root.querySelectorAll<HTMLElement>('[data-mk-stepper-step]')];
  expect(steps).toHaveLength(3);
  expect(steps.every((step) => step.tagName === 'SPAN' && !step.hasAttribute('tabindex') && !step.hasAttribute('disabled'))).toBe(true);
  expect(steps[0]!.getAttribute('aria-current')).toBe('step');
  expect(steps[0]!.textContent).toContain('paso actual');
  fireEvent.click(steps[2]!);
  expect(instance.value).toBe(0);
  instance.next();
  expect(instance.value).toBe(1);
  expect(steps[1]!.getAttribute('aria-current')).toBe('step');
  expect(steps[0]!.textContent).toContain('completado');
  instance.setValue(2);
  expect(steps[2]!.getAttribute('aria-current')).toBe('step');
});

test('<Stepper readOnly> renders an indicator', () => {
  const view = render(<Stepper items={[{ label: 'Cuenta' }, { label: 'Perfil' }]} value={1} readOnly />);
  expect(view.container.querySelectorAll('button')).toHaveLength(0);
  expect(view.container.querySelectorAll('[data-mk-stepper-step]')[1]!.getAttribute('aria-current')).toBe('step');
});
