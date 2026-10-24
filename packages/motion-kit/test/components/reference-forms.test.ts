import { afterEach, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { createQuantity } from '../../src/components/quantity/engine';
import { createInputOtp } from '../../src/components/input-otp/engine';
afterEach(() => { document.body.innerHTML = ''; });

test('quantity stops at the highest valid step when max is not aligned', () => {
  const root = mount('<div><button data-mk-quantity-decrease></button><input type="number" data-mk-quantity-input value="9"/><button data-mk-quantity-increase></button></div>').firstElementChild as HTMLElement;
  const instance = createQuantity(root, { min: 1, max: 10, step: 4 });
  const input = root.querySelector('input')!;
  const plus = root.querySelector<HTMLButtonElement>('[data-mk-quantity-increase]')!;
  plus.click();
  expect(instance.value).toBe(9);
  expect(plus.disabled).toBe(true);
  expect(input.validity.stepMismatch).toBe(false);
  root.querySelector<HTMLButtonElement>('[data-mk-quantity-decrease]')!.click();
  expect(instance.value).toBe(5);
  instance.setValue(10);
  expect(instance.value).toBe(9);
  instance.destroy();
});

test('native form reset synchronizes quantity and OTP silently', async () => {
  const form = mount('<form><div data-quantity><input type="number" value="1" data-mk-quantity-input/></div><div data-otp><span data-mk-otp-slots></span><input value="12" data-mk-otp-input/></div></form>').firstElementChild as HTMLFormElement;
  const onChange = vi.fn();
  const quantity = createQuantity(form.querySelector('[data-quantity]'), { onChange });
  const otp = createInputOtp(form.querySelector('[data-otp]'), { length: 4, onChange });
  quantity.setValue(7); otp.setValue('9876'); onChange.mockClear();
  form.reset();
  await new Promise(resolve => setTimeout(resolve, 5));
  expect(quantity.value).toBe(1);
  expect(otp.value).toBe('12');
  expect(form.querySelector('[data-mk-otp-slots]')!.textContent).toBe('12');
  expect(onChange).not.toHaveBeenCalled();
  quantity.destroy(); otp.destroy();
});

test('cancelling reset leaves control state intact', async () => {
  const form = mount('<form><div><span data-mk-otp-slots></span><input value="12" data-mk-otp-input/></div></form>').firstElementChild as HTMLFormElement;
  const otp = createInputOtp(form.querySelector('div'), { length: 4 });
  otp.setValue('0123');
  form.addEventListener('reset', event => event.preventDefault());
  form.reset();
  await new Promise(resolve => setTimeout(resolve, 5));
  expect(otp.value).toBe('0123');
  expect(form.querySelector('input')!.value).toBe('0123');
  otp.destroy();
});

test('immediate focus or blur after native reset cannot restore stale control values', async () => {
  const form = mount('<form><div data-quantity><input type="number" value="1" data-mk-quantity-input/></div><div data-otp><span data-mk-otp-slots></span><input value="12" data-mk-otp-input/></div></form>').firstElementChild as HTMLFormElement;
  const quantity = createQuantity(form.querySelector('[data-quantity]'));
  const otp = createInputOtp(form.querySelector('[data-otp]'), { length: 4 });
  quantity.setValue(7); otp.setValue('9876');
  form.querySelector<HTMLInputElement>('[data-mk-quantity-input]')!.focus();
  form.reset();
  form.querySelector<HTMLInputElement>('[data-mk-otp-input]')!.focus();
  expect(otp.value).toBe('12');
  expect(quantity.value).toBe(1);
  await new Promise(resolve => setTimeout(resolve, 5));
  expect(otp.value).toBe('12');
  expect(form.querySelector('[data-mk-otp-slots]')!.textContent).toBe('12');
  quantity.destroy(); otp.destroy();
});
