import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { gsap } from '../../src/core/gsap';
import { clean, mount } from '../helpers';
import { media } from '../setup';
import { createInputOtp, springEase } from '../../src/components/input-otp/engine';
import { defineInputOtp, MkInputOtpElement } from '../../src/components/input-otp/element';
import { InputOtp } from '../../src/components/input-otp/react';

defineInputOtp();
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (value = '') => {
  const root = mount(`<div><span data-mk-otp-slots></span><input data-mk-otp-input type="text" aria-label="Code" value="${value}"></div>`).firstElementChild as HTMLElement;
  const slots = root.querySelector<HTMLElement>('[data-mk-otp-slots]')!;
  return { root, input: root.querySelector('input')!, slots, fills: () => [...slots.querySelectorAll<HTMLElement>('.mk-input-otp__fill')] };
};
const paste = (input: HTMLInputElement, text: string) => {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
  input.dispatchEvent(event);
};
const type = (input: HTMLInputElement, text: string) => {
  input.focus();
  input.value = text;
  input.setSelectionRange(text.length, text.length);
  fireEvent.input(input, { inputType: 'insertText' });
};

describe('landing and draining', () => {
  test('an initial code is rendered landed, without tweens', () => {
    const { root, fills } = setup();
    const instance = createInputOtp(root, { length: 4, defaultValue: '12' });
    expect(fills().slice(0, 2).every((fill) => fill.hasAttribute('data-mk-on') && !fill.hasAttribute('style'))).toBe(true);
    expect(gsap.getTweensOf(fills()).length).toBe(0);
    instance.destroy();
  });

  test('several digits land in order with the cascade, removed ones drain last to first', () => {
    const { root, input, fills } = setup();
    const instance = createInputOtp(root, { length: 4, cascade: 50 });
    input.focus();
    paste(input, '1234');
    const delays = fills().map((fill) => gsap.getTweensOf(fill)[0]!.delay());
    expect(delays.map((delay) => Math.round(delay * 1000))).toEqual([0, 50, 100, 150]);
    expect(fills().map((fill) => fill.dataset.mkGlyph).join('')).toBe('1234');
    for (const fill of fills()) gsap.getTweensOf(fill)[0]!.progress(1);
    instance.setValue('1', false);
    const drains = fills().slice(1).map((fill) => Math.round(gsap.getTweensOf(fill)[0]!.delay() * 1000));
    expect(drains).toEqual([100, 50, 0]);
    expect(instance.value).toBe('1');
    expect(root.querySelector('[data-mk-otp-slots]')!.textContent).toBe('1');
    // The glyph stays on the fill until the level has dropped.
    expect(fills()[3]!.dataset.mkGlyph).toBe('4');
    expect(fills()[3]!.hasAttribute('data-mk-on')).toBe(false);
    gsap.getTweensOf(fills()[3]!)[0]!.progress(1);
    expect(fills()[3]!.hasAttribute('data-mk-glyph')).toBe(false);
    instance.destroy();
  });

  test('a new digit interrupts a drain in the same slot', () => {
    const { root, fills } = setup();
    const instance = createInputOtp(root, { length: 4, defaultValue: '12' });
    instance.setValue('1', false);
    const draining = gsap.getTweensOf(fills()[1]!)[0]!;
    instance.setValue('19', false);
    expect(draining.isActive()).toBe(false);
    expect(fills()[1]!.hasAttribute('data-mk-on')).toBe(true);
    expect(fills()[1]!.dataset.mkGlyph).toBe('9');
    instance.destroy();
  });

  test('a letter does not land', () => {
    const { root, input } = setup();
    const instance = createInputOtp(root, { length: 4 });
    type(input, '1a');
    expect(instance.value).toBe('1');
    instance.destroy();
  });

  test('the spring ends on 1; 0 bounce never overshoots, more bounce does', () => {
    const peak = (ease: (p: number) => number) => Math.max(...Array.from({ length: 200 }, (_, i) => ease(i / 200)));
    for (const bounce of [0, 0.2, 0.9]) {
      expect(springEase(bounce)(0)).toBeCloseTo(0);
      expect(springEase(bounce)(1)).toBe(1);
    }
    expect(peak(springEase(0))).toBeLessThanOrEqual(1);
    expect(peak(springEase(0.5))).toBeGreaterThan(1.1);
  });
});

describe('status error', () => {
  test('tints, drains last to first and clears; onChange("") and idle arrive at the end', async () => {
    const { root, input, fills } = setup();
    const onChange = vi.fn();
    const onStatusChange = vi.fn();
    const instance = createInputOtp(root, { length: 3, settle: 0.05, cascade: 10, onChange, onStatusChange });
    type(input, '123');
    onChange.mockClear();
    instance.setStatus('error');
    expect(instance.status).toBe('error');
    expect(root.dataset.mkStatus).toBe('error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.value).toBe('');
    expect(instance.value).toBe('');
    expect(onStatusChange).toHaveBeenCalledExactlyOnceWith('error');
    expect(fills().every((fill) => fill.hasAttribute('data-mk-danger'))).toBe(true);
    const delays = fills().map((fill) => gsap.getTweensOf(fill)[0]!.delay());
    expect(delays[2]!).toBeLessThan(delays[1]!);
    expect(delays[1]!).toBeLessThan(delays[0]!);
    expect(onChange).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith(''), { timeout: 3000 });
    expect(instance.status).toBe('idle');
    expect(root.hasAttribute('data-mk-status')).toBe(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(onStatusChange).toHaveBeenLastCalledWith('idle');
    instance.destroy();
  });

  test('a verdict right after a paste still drains every digit', () => {
    const { root, input, fills } = setup();
    const instance = createInputOtp(root, { length: 4, onComplete: () => instance.setStatus('error') });
    input.focus();
    paste(input, '1234');
    expect(instance.status).toBe('error');
    expect(fills().every((fill) => fill.hasAttribute('data-mk-danger') && fill.dataset.mkGlyph)).toBe(true);
    expect(fills().every((fill) => gsap.getTweensOf(fill).length === 1)).toBe(true);
    instance.destroy();
  });

  test('typing during a reject takes over: idle at once, the digit lands, no late clear', async () => {
    const { root, input, fills } = setup();
    const onChange = vi.fn();
    const instance = createInputOtp(root, { length: 3, settle: 0.05, cascade: 0, onChange });
    type(input, '123');
    instance.setStatus('error');
    onChange.mockClear();
    type(input, '7');
    expect(instance.value).toBe('7');
    expect(instance.status).toBe('idle');
    expect(fills()[0]!.hasAttribute('data-mk-danger')).toBe(false);
    expect(fills()[0]!.dataset.mkGlyph).toBe('7');
    expect(onChange.mock.calls.map(([code]) => code)).toEqual(['', '7']);
    // Slots still draining keep their tint.
    expect(fills()[1]!.hasAttribute('data-mk-danger')).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(instance.value).toBe('7');
    instance.destroy();
  });

  test('reduced motion: instant, reported at once, and a danger ring until the next digit', () => {
    media.reduced = true;
    const { root, input, fills } = setup();
    const onChange = vi.fn();
    const instance = createInputOtp(root, { length: 3, onChange });
    type(input, '123');
    onChange.mockClear();
    instance.setStatus('error');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    expect(instance.status).toBe('idle');
    expect(fills().some((fill) => fill.hasAttribute('data-mk-on'))).toBe(false);
    expect(root.hasAttribute('data-mk-rejected')).toBe(true);
    type(input, '4');
    expect(root.hasAttribute('data-mk-rejected')).toBe(false);
    expect(fills()[0]!.hasAttribute('data-mk-on')).toBe(true);
    instance.destroy();
  });
});

describe('status success', () => {
  test('merges, locks the input and hides the active slot; idle unlocks', () => {
    media.reduced = true;
    const { root, input, slots } = setup();
    const onChange = vi.fn();
    const instance = createInputOtp(root, { length: 3, onChange });
    type(input, '123');
    onChange.mockClear();
    instance.setStatus('success');
    expect(root.dataset.mkStatus).toBe('success');
    expect(input.readOnly).toBe(true);
    expect(slots.style.getPropertyValue('--mk-otp-merge')).toBe('1');
    expect(slots.querySelector('[data-mk-active]')).toBeNull();
    paste(input, '9');
    expect(instance.value).toBe('123');
    expect(onChange).not.toHaveBeenCalled();
    instance.setStatus('idle');
    expect(input.readOnly).toBe(false);
    expect(slots.style.getPropertyValue('--mk-otp-merge')).toBe('');
    instance.destroy();
  });

  test('at creation it is already merged and does not announce', () => {
    const { root, input, slots } = setup('123');
    const onStatusChange = vi.fn();
    const instance = createInputOtp(root, { length: 3, status: 'success', onStatusChange });
    expect(input.readOnly).toBe(true);
    expect(slots.style.getPropertyValue('--mk-otp-merge')).toBe('1');
    expect(gsap.getTweensOf(slots).length).toBe(0);
    expect(onStatusChange).not.toHaveBeenCalled();
    instance.destroy();
  });
});

describe('options and destroy', () => {
  test('colours and sizes become custom properties; caret and disabled apply', () => {
    const { root, input } = setup();
    const before = root.outerHTML;
    const instance = createInputOtp(root, { accentColor: '#123456', slotSize: 50, gap: 4, radius: 8, caret: false, disabled: true, ariaLabel: 'PIN' });
    expect(root.style.getPropertyValue('--mk-otp-accent')).toBe('#123456');
    expect(root.style.getPropertyValue('--mk-otp-size')).toBe('50px');
    expect(root.hasAttribute('data-mk-no-caret')).toBe(true);
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-label')).toBe('PIN');
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('destroy leaves a variable written by someone else on the root', () => {
    const { root } = setup();
    const instance = createInputOtp(root, { accentColor: '#123456' });
    root.style.setProperty('--mk-otp-digit', '#fff');
    instance.destroy();
    expect(root.style.getPropertyValue('--mk-otp-accent')).toBe('');
    expect(root.style.getPropertyValue('--mk-otp-digit')).toBe('#fff');
  });

  test.each([false, true])('destroy mid-reject and mid-merge stops everything and restores the DOM (reduced: %s)', async (reduced) => {
    media.reduced = reduced;
    const first = setup();
    const before = first.root.outerHTML;
    const onChange = vi.fn();
    const onStatusChange = vi.fn();
    const rejected = createInputOtp(first.root, { length: 3, settle: 0.05, cascade: 0, onChange, onStatusChange });
    type(first.input, '123');
    rejected.setStatus('error');
    onChange.mockClear();
    onStatusChange.mockClear();
    rejected.destroy();
    rejected.destroy();
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(onChange).not.toHaveBeenCalled();
    expect(onStatusChange).not.toHaveBeenCalled();
    expect(clean(first.root.outerHTML)).toBe(before);
    expect(gsap.getTweensOf(first.slots).length).toBe(0);

    const second = setup();
    const start = second.root.outerHTML;
    const merged = createInputOtp(second.root, { length: 3 });
    type(second.input, '123');
    merged.setStatus('success');
    merged.destroy();
    expect(clean(second.root.outerHTML)).toBe(start);
    expect(second.input.readOnly).toBe(false);
    rejected.setStatus('success');
    expect(rejected.status).not.toBe('success');
  });
});

describe('element and React', () => {
  test('the status attribute drives the engine and returns to idle after a reject', () => {
    media.reduced = true;
    const element = document.createElement('mk-input-otp') as MkInputOtpElement;
    element.innerHTML = '<span data-mk-otp-slots></span><input data-mk-otp-input type="text" />';
    element.setAttribute('status', 'idle');
    document.body.append(element);
    const input = element.querySelector('input')!;
    type(input, '123456');
    const instance = element.instance;
    element.setAttribute('status', 'success');
    expect(element.instance).toBe(instance);
    expect(input.readOnly).toBe(true);
    element.setAttribute('status', 'error');
    expect(element.getAttribute('status')).toBe('idle');
    expect(element.instance!.value).toBe('');
    expect(input.readOnly).toBe(false);
    type(input, '12');
    element.setAttribute('bounce', '0.5');
    expect(element.instance!.value).toBe('12');
    expect(element.instance).not.toBe(instance);
  });

  test('React applies status and value in place and reports the clear of a reject', () => {
    media.reduced = true;
    const onChange = vi.fn();
    const props = { length: 4, value: '1234', onChange, 'data-testid': 'otp' };
    const view = render(createElement(InputOtp, { ...props, status: 'idle' }));
    const input = view.getByRole('textbox') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Código de un solo uso');
    view.rerender(createElement(InputOtp, { ...props, status: 'success' }));
    expect(input.readOnly).toBe(true);
    view.rerender(createElement(InputOtp, { ...props, status: 'error' }));
    expect(input.readOnly).toBe(false);
    expect(input.value).toBe('');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    // An unchanged value prop does not bring the rejected code back.
    view.rerender(createElement(InputOtp, { ...props, status: 'error', className: 'again' }));
    expect(input.value).toBe('');
  });

  test('React colours and sizes reach the root as custom properties', () => {
    const props = { accentColor: '#ff0000', slotSize: 50, 'data-testid': 'otp' };
    const view = render(createElement(InputOtp, props));
    const root = view.getByTestId('otp');
    expect(root.style.getPropertyValue('--mk-otp-accent')).toBe('#ff0000');
    expect(root.style.getPropertyValue('--mk-otp-size')).toBe('50px');
  });
});
