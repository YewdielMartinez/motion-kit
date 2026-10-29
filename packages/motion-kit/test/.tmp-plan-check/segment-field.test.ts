import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSegmentField } from './segment-field';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const key = (target: Element, name: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
const seg = (root: Element, type: string) => root.querySelector<HTMLElement>(`[data-mk-segment="${type}"]`)!;

describe('segment field', () => {
  test('a Spanish date: day / month / year spinbuttons with names and dashes', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const field = createSegmentField(host, { kind: 'date', locale: 'es' });
    const spins = [...host.querySelectorAll('[role="spinbutton"]')];
    expect(spins.map((s) => s.getAttribute('data-mk-segment'))).toEqual(['day', 'month', 'year']);
    expect(spins.map((s) => s.getAttribute('aria-label'))).toEqual(['día', 'mes', 'año']);
    expect(host.querySelector('[data-mk-segments]')!.textContent).toBe('––/––/––––');
    expect(spins[0]!.getAttribute('inputmode')).toBe('numeric');
    expect(spins[0]!.getAttribute('contenteditable')).toBe('true');
    field.destroy();
    expect(host.innerHTML).toBe('');
  });

  test('arrows start at the given start, step and wrap', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const change = vi.fn();
    createSegmentField(host, { kind: 'time', locale: 'es', start: { hour: 9 }, onChange: change });
    const hour = seg(host, 'hour');
    hour.focus();
    key(hour, 'ArrowUp');
    expect(hour.textContent).toBe('09');
    key(hour, 'ArrowUp');
    expect(hour.getAttribute('aria-valuenow')).toBe('10');
    key(hour, 'Home');
    key(hour, 'ArrowDown');
    expect(hour.textContent).toBe('23');
    expect(change).toHaveBeenLastCalledWith({ hour: 23, minute: null });
  });

  test('typing fills a segment and moves on; the group says when it is complete', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const field = createSegmentField(host, { kind: 'time', locale: 'es' });
    const hour = seg(host, 'hour');
    hour.focus();
    key(hour, '1');
    expect(document.activeElement).toBe(hour);
    key(hour, '3');
    expect(hour.textContent).toBe('13');
    expect(document.activeElement).toBe(seg(host, 'minute'));
    key(seg(host, 'minute'), '7');
    expect(seg(host, 'minute').textContent).toBe('07');
    expect(field.values()).toEqual({ hour: 13, minute: 7 });
    expect(field.element.hasAttribute('data-mk-complete')).toBe(true);
    key(seg(host, 'minute'), 'Backspace');
    expect(seg(host, 'minute').textContent).toBe('––');
    expect(field.element.hasAttribute('data-mk-complete')).toBe(false);
    key(seg(host, 'minute'), 'Backspace');
    expect(document.activeElement).toBe(hour);
  });

  test('a shorter month pulls the day in', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const field = createSegmentField(host, { kind: 'date', locale: 'es' });
    field.setValues({ day: 31, month: 1, year: 2026 });
    const month = seg(host, 'month');
    month.focus();
    key(month, 'ArrowUp');
    expect(field.values()).toEqual({ day: 28, month: 2, year: 2026 });
    expect(seg(host, 'day').textContent).toBe('28');
  });

  test('12-hour time: a and p pick the day period', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const field = createSegmentField(host, { kind: 'time', locale: 'en-US' });
    const period = seg(host, 'dayPeriod');
    period.focus();
    key(period, 'p');
    expect(period.textContent).toBe('PM');
    key(period, 'a');
    expect(field.values().dayPeriod).toBe(0);
    expect(seg(host, 'hour').getAttribute('aria-valuemax')).toBe('12');
  });

  test('phones: beforeinput digits are typed, the DOM is never edited by the browser', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const field = createSegmentField(host, { kind: 'date', locale: 'es' });
    const month = seg(host, 'month');
    month.focus();
    const event = new InputEvent('beforeinput', { data: '5', inputType: 'insertText', bubbles: true, cancelable: true });
    month.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(field.values().month).toBe(5);
    expect(document.activeElement).toBe(seg(host, 'year'));
  });

  test('disabled: no tab stops and no edits; invalid marks the group', () => {
    const host = mount('<div></div>').firstElementChild as HTMLElement;
    const field = createSegmentField(host, { kind: 'time', locale: 'es', disabled: true });
    const hour = seg(host, 'hour');
    expect(hour.hasAttribute('tabindex')).toBe(false);
    key(hour, 'ArrowUp');
    expect(field.values().hour).toBeNull();
    field.invalid(true);
    expect(field.element.getAttribute('aria-invalid')).toBe('true');
    field.invalid(false);
    expect(field.element.hasAttribute('aria-invalid')).toBe(false);
  });
});
