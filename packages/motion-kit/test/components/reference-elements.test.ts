import { afterEach, expect, test } from 'vitest';
import { defineQuantity, MkQuantityElement } from '../../src/components/quantity/element';
import { definePagination, MkPaginationElement } from '../../src/components/pagination/element';
import { defineInputOtp, MkInputOtpElement } from '../../src/components/input-otp/element';

defineQuantity(); definePagination(); defineInputOtp();
afterEach(() => { document.body.innerHTML = ''; });

test('quantity element preserves edited value across limits, with explicit value taking precedence', () => {
  const root = document.createElement('mk-quantity') as MkQuantityElement;
  root.innerHTML = '<button data-mk-quantity-decrease></button><input type="number" value="1" data-mk-quantity-input/><button data-mk-quantity-increase></button>';
  document.body.append(root);
  root.instance!.setValue(5);
  root.setAttribute('max', '7');
  expect(root.instance!.value).toBe(5);
  root.setAttribute('max', '3');
  expect(root.instance!.value).toBe(3);
  root.setAttribute('value', '2');
  expect(root.instance!.value).toBe(2);
});

test('pagination element preserves selection across total changes and clamps it', () => {
  const root = document.createElement('mk-pagination') as MkPaginationElement;
  root.innerHTML = '<button data-mk-pagination-previous></button><span data-mk-pagination-pages></span><button data-mk-pagination-next></button>';
  document.body.append(root);
  root.instance!.setPage(5);
  root.setAttribute('total-pages', '30');
  expect(root.instance!.page).toBe(5);
  root.setAttribute('total-pages', '3');
  expect(root.instance!.page).toBe(3);
  root.setAttribute('page', '2');
  expect(root.instance!.page).toBe(2);
});

test('OTP element retains native editing when mask or length changes', () => {
  const root = document.createElement('mk-input-otp') as MkInputOtpElement;
  root.innerHTML = '<span data-mk-otp-slots></span><input data-mk-otp-input type="text" />';
  document.body.append(root);
  root.instance!.setValue('012345');
  root.setAttribute('mask', 'true');
  expect(root.instance!.value).toBe('012345');
  expect(root.querySelector('[data-mk-otp-slots]')!.textContent).toBe('••••••');
  root.setAttribute('length', '4');
  expect(root.instance!.value).toBe('0123');
  root.setAttribute('value', '0000');
  expect(root.instance!.value).toBe('0000');
});

test('pagination safely bounds extreme finite totals without unbounded rendering', () => {
  const root = document.createElement('mk-pagination') as MkPaginationElement;
  root.setAttribute('total-pages', '1e30');
  root.setAttribute('page', '1e30');
  root.innerHTML = '<span data-mk-pagination-pages></span>';
  document.body.append(root);
  expect(root.instance!.totalPages).toBeLessThan(Number.MAX_SAFE_INTEGER);
  expect(root.querySelectorAll('[data-mk-page]').length).toBeLessThan(7);
});
