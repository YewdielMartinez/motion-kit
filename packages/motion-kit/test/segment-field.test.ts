import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { mount } from './helpers';
import { media } from './setup';
import { createSegmentField } from '../src/core/segment-field';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const make = (options: Partial<Parameters<typeof createSegmentField>[1]> = {}) => {
  const root = mount('<div></div>').firstElementChild as HTMLElement;
  const onChange = vi.fn();
  const field = createSegmentField(root, { kind: 'date', locale: 'es', onChange, ...options });
  const seg = (type: string) => root.querySelector<HTMLElement>(`[data-mk-segment="${type}"]`)!;
  return { root, field, onChange, seg };
};
const keys = (text: string) => {
  for (const key of text) fireEvent.keyDown(document.activeElement!, { key });
};

describe('segment field', () => {
  test('spinbuttons in the locale order, contenteditable with the number pad, placeholders when empty', () => {
    const { field, seg } = make();
    const spins = [...field.element.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
    expect(spins.map((s) => s.dataset.mkSegment)).toEqual(['day', 'month', 'year']);
    expect(field.element.getAttribute('role')).toBe('group');
    expect(field.element.textContent).toBe('dd/mm/aaaa');
    expect(seg('day').getAttribute('contenteditable')).toBe('true');
    expect(seg('day').getAttribute('inputmode')).toBe('numeric');
    expect(seg('day').getAttribute('aria-label')).toBe('día');
    expect(seg('day').getAttribute('aria-valuetext')).toBe('Vacío');
    expect(seg('day').hasAttribute('data-mk-empty')).toBe(true);
  });

  test('typing fills each segment and moves on; the year waits for four digits', () => {
    const { field, onChange, seg } = make();
    seg('day').focus();
    keys('2311');
    expect(document.activeElement).toBe(seg('year'));
    keys('202');
    expect(seg('year').textContent).toBe('202');
    expect(field.values()).toEqual({ day: 23, month: 11, year: null });
    keys('6');
    expect(field.values()).toEqual({ day: 23, month: 11, year: 2026 });
    expect(onChange).toHaveBeenLastCalledWith({ day: 23, month: 11, year: 2026 });
    expect(field.element.textContent).toBe('23/11/2026');
  });

  test('a partial year is taken as typed when focus leaves', () => {
    const { field, seg } = make();
    seg('year').focus();
    keys('99');
    seg('day').focus();
    expect(field.values().year).toBe(99);
  });

  test('arrows step with wrap, Home/End jump, ←/→ move between segments', () => {
    const { field, seg } = make();
    field.setValues({ day: 31, month: 12, year: 2026 });
    seg('day').focus();
    fireEvent.keyDown(seg('day'), { key: 'ArrowUp' });
    expect(field.values().day).toBe(1);
    fireEvent.keyDown(seg('day'), { key: 'End' });
    expect(field.values().day).toBe(31);
    fireEvent.keyDown(seg('day'), { key: 'PageDown' });
    expect(field.values().day).toBe(24);
    fireEvent.keyDown(seg('day'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(seg('month'));
    fireEvent.keyDown(seg('month'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(seg('day'));
  });

  test('Backspace empties the segment, then moves back', () => {
    const { field, onChange, seg } = make();
    field.setValues({ day: 3, month: 4, year: 2026 });
    seg('month').focus();
    fireEvent.keyDown(seg('month'), { key: 'Backspace' });
    expect(field.values().month).toBeNull();
    expect(onChange).toHaveBeenLastCalledWith({ day: 3, month: null, year: 2026 });
    fireEvent.keyDown(seg('month'), { key: 'Backspace' });
    expect(document.activeElement).toBe(seg('day'));
  });

  test('every key is ours: letters do nothing, the text stays the controller’s', () => {
    const { seg } = make();
    seg('day').focus();
    const event = fireEvent.keyDown(seg('day'), { key: 'x' });
    expect(event).toBe(false);
    expect(seg('day').textContent).toBe('dd');
  });

  test('phones: beforeinput digits type, deletions erase, nothing else is written', () => {
    const { field, seg } = make();
    seg('day').focus();
    const typed = new InputEvent('beforeinput', { inputType: 'insertText', data: '0', bubbles: true, cancelable: true });
    seg('day').dispatchEvent(typed);
    expect(typed.defaultPrevented).toBe(true);
    seg('day').dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: '5', bubbles: true, cancelable: true }));
    expect(field.values().day).toBe(5);
    expect(document.activeElement).toBe(seg('month'));
    seg('day').focus();
    seg('day').dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', bubbles: true, cancelable: true }));
    expect(field.values().day).toBeNull();
  });

  test('time in 12 h: the period answers to "a" and "p"; minute steps', () => {
    const { field, seg } = make({ kind: 'time', locale: 'en-US', steps: { minute: 15 } });
    expect([...field.element.querySelectorAll('[role="spinbutton"]')].map((s) => (s as HTMLElement).dataset.mkSegment)).toEqual(['hour', 'minute', 'dayPeriod']);
    field.setValues({ hour: 1, minute: 30, dayPeriod: 1 });
    seg('dayPeriod').focus();
    fireEvent.keyDown(seg('dayPeriod'), { key: 'a' });
    expect(field.values().dayPeriod).toBe(0);
    expect(seg('dayPeriod').textContent).toBe('AM');
    seg('minute').focus();
    fireEvent.keyDown(seg('minute'), { key: 'ArrowDown' });
    expect(field.values().minute).toBe(15);
  });

  test('setValues is quiet, ignores keys the field lacks; invalid and destroy', () => {
    const { root, field, onChange } = make();
    field.setValues({ day: 2, month: 3, year: 2026, hour: 5 });
    expect(onChange).not.toHaveBeenCalled();
    expect(field.element.textContent).toBe('02/03/2026');
    field.invalid(true);
    expect(field.element.getAttribute('aria-invalid')).toBe('true');
    field.invalid(false);
    expect(field.element.hasAttribute('aria-invalid')).toBe(false);
    field.destroy();
    expect(root.innerHTML).toBe('');
  });

  test('readOnly: focusable, no editing', () => {
    const { field, seg } = make({ readOnly: true });
    field.setValues({ day: 2, month: 3, year: 2026 });
    expect(seg('day').hasAttribute('contenteditable')).toBe(false);
    seg('day').focus();
    fireEvent.keyDown(seg('day'), { key: 'ArrowUp' });
    expect(field.values().day).toBe(2);
  });
});
