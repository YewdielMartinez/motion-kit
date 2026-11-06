import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { mount } from '../helpers';
import { createInputOtp } from '../../src/components/input-otp/engine';
import { InputOtp } from '../../src/components/input-otp/react';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });
const setup = () => {
  const root = mount('<div><span data-mk-otp-slots><i>Fallback</i></span><input data-mk-otp-input type="text" aria-label="Code" value="01"></div>').firstElementChild as HTMLElement;
  return { root, input: root.querySelector('input')!, slots: root.querySelector<HTMLElement>('[data-mk-otp-slots]')! };
};

describe('input-otp', () => {
  test('pastes digit-only codes with leading zero and completes once per changed full value', () => {
    const { root, input, slots } = setup();
    const onChange = vi.fn();
    const onComplete = vi.fn();
    const instance = createInputOtp(root, { length: 6, onChange, onComplete });
    input.focus();
    input.setSelectionRange(0, 2);
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '00 12-34 ignored 99' } });
    input.dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(true);
    expect(instance.value).toBe('001234');
    expect(input.selectionStart).toBe(6);
    expect(slots.textContent).toBe('001234');
    expect(onComplete).toHaveBeenCalledExactlyOnceWith('001234');
    instance.setValue('001234');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    instance.destroy();
  });

  test('accepts real-input autofill, preserves filtering caret and leaves native keyboard edits available', () => {
    const { root, input, slots } = setup();
    const instance = createInputOtp(root);
    expect(input.autocomplete).toBe('one-time-code');
    expect(input.inputMode).toBe('numeric');
    expect(root.querySelectorAll('input')).toHaveLength(1);
    input.focus();
    input.value = '098765';
    input.setSelectionRange(6, 6);
    fireEvent.input(input, { inputType: 'insertReplacementText' });
    expect(instance.value).toBe('098765');
    // Arrows move a held slot: ArrowLeft from the end holds the last digit (typing replaces it, Backspace deletes it).
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
    input.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(true);
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 6]);
    expect(slots.children[5]!.hasAttribute('data-mk-active')).toBe(true);
    input.setSelectionRange(2, 2);
    fireEvent.keyUp(input, { key: 'ArrowLeft' });
    expect(slots.children[2]!.hasAttribute('data-mk-active')).toBe(true);
    const backspace = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    input.dispatchEvent(backspace);
    expect(backspace.defaultPrevented).toBe(false);
    input.value = '08765';
    input.setSelectionRange(1, 1);
    fireEvent.input(input, { inputType: 'deleteContentBackward' });
    expect(instance.value).toBe('08765');
    expect(input.selectionStart).toBe(1);
    input.value = '0a87';
    input.setSelectionRange(2, 2);
    fireEvent.input(input);
    expect(instance.value).toBe('087');
    expect(input.selectionStart).toBe(1);
    instance.destroy();
  });

  test('defers composition filtering and masks only decorative cells', () => {
    const { root, input, slots } = setup();
    const onChange = vi.fn();
    const instance = createInputOtp(root, { length: 4, mask: true, onChange });
    input.value = '1a2';
    fireEvent.input(input, { isComposing: true });
    expect(instance.value).toBe('01');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.compositionEnd(input);
    expect(input.value).toBe('12');
    expect(slots.textContent).toBe('••');
    expect(slots.getAttribute('aria-hidden')).toBe('true');
    instance.setValue('987654');
    expect(instance.value).toBe('9876');
    expect(root.hasAttribute('data-mk-complete')).toBe(true);
    instance.destroy();
  });

  test('destroy restores values/cell identity and removes input and document listeners', () => {
    const { root, input, slots } = setup();
    const before = root.outerHTML;
    const original = slots.firstChild;
    const onChange = vi.fn();
    const instance = createInputOtp(root, { length: 4, onChange });
    instance.setValue('4321');
    instance.destroy();
    instance.destroy();
    expect(root.outerHTML).toBe(before);
    expect(input.value).toBe('01');
    expect(slots.firstChild).toBe(original);
    onChange.mockClear();
    input.value = '9999';
    fireEvent.input(input);
    fireEvent(document, new Event('selectionchange'));
    instance.setValue('1234');
    expect(input.value).toBe('9999');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('React rerenders controlled codes and invokes the latest completion callback', () => {
    const oldComplete = vi.fn();
    const latestComplete = vi.fn();
    const view = render(createElement(InputOtp, { length: 4, value: '0012', onComplete: oldComplete }));
    const input = view.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('0012');
    view.rerender(createElement(InputOtp, { length: 4, value: '0456', onComplete: latestComplete }));
    expect(input.value).toBe('0456');
    input.value = '0789';
    input.setSelectionRange(4, 4);
    fireEvent.input(input);
    expect(latestComplete).toHaveBeenCalledExactlyOnceWith('0789');
    expect(oldComplete).not.toHaveBeenCalled();
  });

  test('React preserves an edited uncontrolled code when its presentation changes', () => {
    const view = render(createElement(InputOtp, { length: 4, defaultValue: '0012' }));
    const input = view.getByRole('textbox') as HTMLInputElement;
    input.value = '0456';
    input.setSelectionRange(4, 4);
    fireEvent.input(input);
    view.rerender(createElement(InputOtp, { length: 4, defaultValue: '0012', mask: true }));
    expect(input.value).toBe('0456');
    expect(view.container.querySelector('[data-mk-otp-slots]')!.textContent).toBe('••••');
  });
});


describe('input-otp: held slots', () => {
  test('a click on a filled slot holds its digit, so the first digit can be replaced or deleted', () => {
    const { root, input, slots } = setup();
    const instance = createInputOtp(root);
    input.focus();
    input.value = '4567';
    input.setSelectionRange(4, 4);
    fireEvent.input(input, { inputType: 'insertText' });
    [...slots.children].forEach((slot, i) => {
      (slot as HTMLElement).getBoundingClientRect = () => ({ left: i * 50, right: i * 50 + 44, top: 0, bottom: 56, width: 44, height: 56, x: i * 50, y: 0, toJSON() {} }) as DOMRect;
    });
    fireEvent.click(input, { clientX: 10 });
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 1]);
    expect(slots.children[0]!.hasAttribute('data-mk-active')).toBe(true);
    // Backspace on the held first digit deletes it (natively: the selection is removed).
    input.value = '567';
    input.setSelectionRange(0, 0);
    fireEvent.input(input, { inputType: 'deleteContentBackward' });
    expect(instance.value).toBe('567');
    // Typing over a held digit replaces it and holds the next one.
    fireEvent.click(input, { clientX: 60 });
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 2]);
    input.value = '597';
    input.setSelectionRange(2, 2);
    fireEvent.input(input, { inputType: 'insertText' });
    expect(instance.value).toBe('597');
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 3]);
    // Home holds the first digit; End leaves a caret after the last.
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 1]);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3]);
    instance.destroy();
  });
});
