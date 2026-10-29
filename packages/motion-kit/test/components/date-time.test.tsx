import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createTimeField } from '../../src/components/time-field/engine';
import { TimeField } from '../../src/components/time-field/react';
import { rangeKeys } from '../../src/core/date-range';
import { bandDuration, createRangeCalendar } from '../../src/components/range-calendar/engine';
import { RangeCalendar } from '../../src/components/range-calendar/react';
import { createDateRangePicker } from '../../src/components/date-range-picker/engine';
import { DateRangePicker } from '../../src/components/date-range-picker/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html: string) => mount(html).firstElementChild as HTMLElement;
const seg = (root: Element, type: string) => root.querySelector<HTMLElement>(`[data-mk-segment="${type}"]`)!;

describe('time field', () => {
  test('Spanish 24 h: hour and minute spinbuttons; the value in a hidden input', () => {
    const root = host('<div class="mk-time-field"></div>');
    createTimeField(root, { value: '09:30', name: 'hora', locale: 'es' });
    expect(root.querySelector('[data-mk-segments]')!.getAttribute('aria-label')).toBe('Hora');
    expect([seg(root, 'hour').textContent, seg(root, 'minute').textContent]).toEqual(['09', '30']);
    expect(root.querySelector('[data-mk-segment="dayPeriod"]')).toBeNull();
    expect(root.querySelector<HTMLInputElement>('input[type="hidden"][name="hora"]')!.value).toBe('09:30');
  });

  test('minuteStep: ArrowUp on the minutes adds 15 and reports it', () => {
    const root = host('<div class="mk-time-field"></div>');
    const onChange = vi.fn();
    const events: unknown[] = [];
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail.value));
    const field = createTimeField(root, { value: '09:30', minuteStep: 15, locale: 'es', onChange });
    const minute = seg(root, 'minute');
    minute.focus();
    fireEvent.keyDown(minute, { key: 'ArrowUp' });
    expect(field.value).toBe('09:45');
    expect(onChange).toHaveBeenLastCalledWith('09:45');
    expect(events).toEqual(['09:45']);
  });

  test('en-US 12 h: 13:05 shows 01 PM; "a" switches to the morning', () => {
    const root = host('<div class="mk-time-field"></div>');
    const field = createTimeField(root, { value: '13:05', locale: 'en-US' });
    expect([seg(root, 'hour').textContent, seg(root, 'dayPeriod').textContent]).toEqual(['01', 'PM']);
    const period = seg(root, 'dayPeriod');
    period.focus();
    fireEvent.keyDown(period, { key: 'a' });
    expect(field.value).toBe('01:05');
  });

  test('min and max mark the group invalid until the time fits', () => {
    const root = host('<div class="mk-time-field"></div>');
    const field = createTimeField(root, { value: '09:00', min: '10:00', max: '20:00', locale: 'es' });
    const group = root.querySelector('[data-mk-segments]')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    const hour = seg(root, 'hour');
    hour.focus();
    fireEvent.keyDown(hour, { key: 'ArrowUp' });
    expect(field.value).toBe('10:00');
    expect(group.hasAttribute('aria-invalid')).toBe(false);
  });

  test('typing a time fills it segment by segment', () => {
    const root = host('<div class="mk-time-field"></div>');
    const onChange = vi.fn();
    const field = createTimeField(root, { locale: 'es', onChange });
    seg(root, 'hour').focus();
    for (const key of '1745') fireEvent.keyDown(document.activeElement!, { key });
    expect(field.value).toBe('17:45');
    expect(onChange).toHaveBeenLastCalledWith('17:45');
  });

  test('clearing a segment reports null; setValue fills it again; destroy restores', () => {
    const root = host('<div class="mk-time-field"></div>');
    const before = root.outerHTML;
    const onChange = vi.fn();
    const field = createTimeField(root, { value: '09:30', name: 'hora', locale: 'es', onChange });
    const minute = seg(root, 'minute');
    minute.focus();
    fireEvent.keyDown(minute, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(root.querySelector<HTMLInputElement>('input[name="hora"]')!.value).toBe('');
    field.setValue('18:00');
    expect(field.value).toBe('18:00');
    expect(seg(root, 'hour').textContent).toBe('18');
    field.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React: a controlled value', () => {
    const view = render(<TimeField value="09:30" locale="es" />);
    view.rerender(<TimeField value="11:15" locale="es" />);
    expect(view.container.querySelector('[data-mk-segment="hour"]')!.textContent).toBe('11');
  });
});

describe('range calendar', () => {
  const make = (options: Parameters<typeof createRangeCalendar>[1] = {}) => {
    const root = host('<div class="mk-range-calendar"></div>');
    const calendar = createRangeCalendar(root, { month: '2026-11-01', today: '2026-11-10', locale: 'es', ...options });
    return { root, calendar };
  };
  const day = (root: Element, key: string) => root.querySelector<HTMLButtonElement>(`[data-mk-day="${key}"]`)!;

  test('a Spanish month starting on Monday, with one tabbable day', () => {
    const { root } = make();
    expect(root.querySelector('[data-mk-range-title]')!.textContent).toBe('Noviembre de 2026');
    const grid = root.querySelector('[role="grid"]')!;
    expect(grid.getAttribute('aria-label')).toBe('noviembre de 2026');
    expect([...grid.querySelectorAll('[role="columnheader"]')].map((h) => h.textContent)).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
    expect(grid.querySelectorAll('button[data-mk-day]').length).toBe(30);
    expect(day(root, '2026-11-10').hasAttribute('data-mk-today')).toBe(true);
    expect(day(root, '2026-11-23').getAttribute('aria-label')).toBe('lunes, 23 de noviembre de 2026');
    expect(root.querySelectorAll('button[data-mk-day][tabindex="0"]').length).toBe(1);
    expect(day(root, '2026-11-10').getAttribute('tabindex')).toBe('0');
  });

  test('two clicks pick an ordered range; the days and cells say so', () => {
    const onChange = vi.fn();
    const events: unknown[] = [];
    const { root, calendar } = make({ onChange });
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail));
    day(root, '2026-11-20').click();
    expect(day(root, '2026-11-20').hasAttribute('data-mk-anchor')).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    day(root, '2026-11-17').click();
    expect(rangeKeys(calendar.value!)).toEqual({ start: '2026-11-17', end: '2026-11-20' });
    expect(events).toEqual([{ start: '2026-11-17', end: '2026-11-20', length: 4 }]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(day(root, '2026-11-17').hasAttribute('data-mk-range-start')).toBe(true);
    expect(day(root, '2026-11-20').hasAttribute('data-mk-range-end')).toBe(true);
    expect(['17', '18', '19', '20'].every((d) => day(root, `2026-11-${d}`).hasAttribute('data-mk-in-range'))).toBe(true);
    expect(day(root, '2026-11-18').closest('[role="gridcell"]')!.getAttribute('aria-selected')).toBe('true');
    expect(day(root, '2026-11-21').hasAttribute('data-mk-in-range')).toBe(false);
  });

  test('while choosing the end, hovering previews the range', () => {
    const { root } = make();
    day(root, '2026-11-20').click();
    fireEvent.pointerOver(day(root, '2026-11-22'));
    expect(['20', '21', '22'].every((d) => day(root, `2026-11-${d}`).hasAttribute('data-mk-preview'))).toBe(true);
    expect(day(root, '2026-11-23').hasAttribute('data-mk-preview')).toBe(false);
  });

  test('unavailable days can be neither picked nor crossed', () => {
    const { root, calendar } = make({ unavailable: ['2026-11-15'] });
    expect(day(root, '2026-11-15').getAttribute('aria-disabled')).toBe('true');
    day(root, '2026-11-15').click();
    expect(day(root, '2026-11-15').hasAttribute('data-mk-anchor')).toBe(false);
    day(root, '2026-11-10').click();
    day(root, '2026-11-20').click();
    expect(calendar.value).toBeNull();
    expect(day(root, '2026-11-20').hasAttribute('data-mk-anchor')).toBe(true);
  });

  test('keyboard: arrows move focus, PageDown changes month, Enter picks', () => {
    const { root } = make();
    day(root, '2026-11-10').focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(day(root, '2026-11-11'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(day(root, '2026-11-18'));
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' });
    expect(root.querySelector('[data-mk-range-title]')!.textContent).toBe('Diciembre de 2026');
    expect(document.activeElement).toBe(day(root, '2026-12-18'));
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(day(root, '2026-12-18').hasAttribute('data-mk-anchor')).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(document.activeElement).toBe(day(root, '2026-12-14'));
  });

  test('min and max; the header buttons change month', () => {
    const { root, calendar } = make({ min: '2026-11-05', max: '2026-12-10' });
    expect(day(root, '2026-11-04').getAttribute('aria-disabled')).toBe('true');
    root.querySelector<HTMLButtonElement>('[data-mk-range-next]')!.click();
    expect(calendar.month.getMonth()).toBe(11);
    expect(day(root, '2026-12-11').getAttribute('aria-disabled')).toBe('true');
    expect(root.querySelectorAll('button[data-mk-day][tabindex="0"]').length).toBe(1);
    calendar.prev();
    expect(root.querySelector('[data-mk-range-title]')!.textContent).toBe('Noviembre de 2026');
  });

  test('two months, setValue and destroy', () => {
    const { root, calendar } = make({ visibleMonths: 2 });
    expect([...root.querySelectorAll('[role="grid"]')].map((g) => g.getAttribute('aria-label'))).toEqual(['noviembre de 2026', 'diciembre de 2026']);
    expect(root.querySelector('[data-mk-range-title]')!.textContent).toBe('Noviembre–diciembre de 2026');
    calendar.setValue({ start: '2026-12-01', end: '2026-12-03' }, false);
    expect(day(root, '2026-12-02').hasAttribute('data-mk-in-range')).toBe(true);
    calendar.setValue({ start: '2027-03-01', end: '2027-03-02' }, false);
    expect(day(root, '2027-03-01').hasAttribute('data-mk-range-start')).toBe(true);
    calendar.destroy();
    expect(root.outerHTML).toBe('<div class="mk-range-calendar"></div>');
  });

  test('React: a controlled value', () => {
    const view = render(<RangeCalendar month="2026-11-01" locale="es" value={{ start: '2026-11-02', end: '2026-11-04' }} />);
    view.rerender(<RangeCalendar month="2026-11-01" locale="es" value={{ start: '2026-11-09', end: '2026-11-11' }} />);
    expect(view.container.querySelector('[data-mk-day="2026-11-10"]')!.hasAttribute('data-mk-in-range')).toBe(true);
    expect(view.container.querySelector('[data-mk-day="2026-11-03"]')!.hasAttribute('data-mk-in-range')).toBe(false);
  });
});

describe('date range picker', () => {
  const make = (options: Parameters<typeof createDateRangePicker>[1] = {}) => {
    const root = host('<div class="mk-date-range-picker"></div>');
    const picker = createDateRangePicker(root, { locale: 'es', today: '2026-11-10', ...options });
    return { root, picker };
  };
  const group = (root: Element, which: 'start' | 'end') => root.querySelector<HTMLElement>(`[data-mk-range-${which}]`)!;
  const typeDate = (target: Element, digits: string) => {
    target.querySelector<HTMLElement>('[role="spinbutton"]')!.focus();
    for (const digit of digits) fireEvent.keyDown(document.activeElement!, { key: digit });
  };

  test('two segmented dates, a calendar button and hidden inputs', () => {
    const { root } = make({ value: { start: '2026-11-23', end: '2026-11-26' }, name: 'viaje' });
    expect(root.querySelector('[data-mk-range-field]')!.getAttribute('aria-label')).toBe('Fechas');
    expect(group(root, 'start').getAttribute('aria-label')).toBe('Fecha de inicio');
    expect(group(root, 'end').getAttribute('aria-label')).toBe('Fecha de fin');
    expect(group(root, 'start').textContent).toBe('23/11/2026');
    expect(group(root, 'end').textContent).toBe('26/11/2026');
    expect(group(root, 'end').querySelector('[data-mk-segment="day"]')!.getAttribute('aria-label')).toBe('día de fin');
    expect(root.querySelector('button[data-mk-range-button]')!.getAttribute('aria-label')).toBe('Abrir calendario');
    expect(root.querySelector<HTMLInputElement>('input[name="viaje[start]"]')!.value).toBe('2026-11-23');
    expect(root.querySelector<HTMLInputElement>('input[name="viaje[end]"]')!.value).toBe('2026-11-26');
  });

  test('an end before the start is invalid and explained; fixing it reports the range once', () => {
    const onChange = vi.fn();
    const { root, picker } = make({ onChange });
    typeDate(group(root, 'start'), '23112026');
    typeDate(group(root, 'end'), '20112026');
    const field = root.querySelector('[data-mk-range-field]')!;
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('[data-mk-range-error]')!.textContent).toBe('La fecha de fin es anterior a la de inicio');
    expect(onChange).not.toHaveBeenCalled();
    typeDate(group(root, 'end'), '26112026');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(rangeKeys(picker.value!)).toEqual({ start: '2026-11-23', end: '2026-11-26' });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('bounds and unavailable days explain themselves', () => {
    const { root } = make({ min: '2026-11-05', unavailable: ['2026-11-25'] });
    typeDate(group(root, 'start'), '01112026');
    typeDate(group(root, 'end'), '03112026');
    expect(root.querySelector('[data-mk-range-error]')!.textContent).toBe('Fecha fuera del rango permitido');
    typeDate(group(root, 'start'), '23112026');
    typeDate(group(root, 'end'), '27112026');
    expect(root.querySelector('[data-mk-range-error]')!.textContent).toBe('El rango incluye días no disponibles');
  });

  test('the calendar button opens a range calendar; picking fills the fields, closes and refocuses the button', () => {
    const onChange = vi.fn();
    const { root, picker } = make({ value: { start: '2026-11-23', end: '2026-11-26' }, onChange });
    const button = root.querySelector<HTMLButtonElement>('button[data-mk-range-button]')!;
    button.focus();
    button.click();
    expect(picker.isOpen).toBe(true);
    const dialog = root.querySelector('dialog[data-mk-range-popover]')!;
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.activeElement).toBe(dialog.querySelector('[data-mk-day="2026-11-23"]'));
    dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-24"]')!.click();
    dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-28"]')!.click();
    expect(rangeKeys(picker.value!)).toEqual({ start: '2026-11-24', end: '2026-11-28' });
    expect(group(root, 'end').textContent).toBe('28/11/2026');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(picker.isOpen).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  test('a preset sets the range and closes', () => {
    const { root, picker } = make({ presets: [{ label: 'Puente de diciembre', start: '2026-12-05', end: '2026-12-08' }] });
    root.querySelector<HTMLButtonElement>('button[data-mk-range-button]')!.click();
    const preset = root.querySelector<HTMLButtonElement>('[data-mk-range-preset]')!;
    expect(preset.textContent).toBe('Puente de diciembre');
    preset.click();
    expect(rangeKeys(picker.value!)).toEqual({ start: '2026-12-05', end: '2026-12-08' });
    expect(group(root, 'start').textContent).toBe('05/12/2026');
    expect(picker.isOpen).toBe(false);
  });

  test('destroy restores the root; React follows a controlled value', () => {
    const { root, picker } = make({ value: { start: '2026-11-23', end: '2026-11-26' } });
    picker.destroy();
    expect(root.outerHTML).toBe('<div class="mk-date-range-picker"></div>');
    const view = render(<DateRangePicker locale="es" value={{ start: '2026-11-23', end: '2026-11-26' }} />);
    view.rerender(<DateRangePicker locale="es" value={{ start: '2026-12-01', end: '2026-12-02' }} />);
    expect(view.container.querySelector('[data-mk-range-start]')!.textContent).toBe('01/12/2026');
  });
});

describe('range popover motion', () => {
  const open = (options: Parameters<typeof createDateRangePicker>[1] = {}) => {
    const root = host('<div class="mk-date-range-picker"></div>');
    const picker = createDateRangePicker(root, { locale: 'es', today: '2026-11-10', ...options });
    root.querySelector<HTMLButtonElement>('button[data-mk-range-button]')!.click();
    return { root, picker, dialog: root.querySelector<HTMLElement>('dialog')! };
  };

  test('the calendar is laid out by data attributes, which the closing copy keeps (it drops roles)', () => {
    const root = host('<div class="mk-range-calendar"></div>');
    createRangeCalendar(root, { month: '2026-11-01', locale: 'es' });
    const grid = root.querySelector('[data-mk-range-month]')!;
    expect(grid.getAttribute('role')).toBe('grid');
    expect(grid.querySelectorAll('[data-mk-range-weekday]').length).toBe(7);
    expect(grid.querySelectorAll('[data-mk-range-week]').length).toBe(6);
    expect(grid.querySelectorAll('[data-mk-range-cell]').length).toBe(42);
    expect(bandDuration(1)).toBe(0.3);
    expect(bandDuration(31)).toBeCloseTo(0.22 + 0.35 * (30 / 31));
  });

  test('the popover is styled by class and its content flows in like a menu', () => {
    media.reduced = false;
    const { dialog } = open({ presets: [{ label: 'Puente', start: '2026-12-05', end: '2026-12-08' }] });
    expect(dialog.classList.contains('mk-range-popover')).toBe(true);
    for (const part of dialog.querySelectorAll<HTMLElement>('[data-mk-range-presets], [data-mk-range-header], [data-mk-range-month]')) expect(part.style.opacity).toBe('0');
  });

  test('a picked range stays in view while its band draws, then the popover folds back', () => {
    media.reduced = false;
    vi.useFakeTimers();
    try {
      const { picker, dialog } = open({ value: { start: '2026-11-23', end: '2026-11-26' } });
      dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-24"]')!.click();
      dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-28"]')!.click();
      const hold = (bandDuration(5) + 0.35) * 1000;
      vi.advanceTimersByTime(hold - 50);
      expect(picker.isOpen).toBe(true);
      vi.advanceTimersByTime(100);
      expect(picker.isOpen).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test('touching the calendar while a picked range settles keeps the popover open', () => {
    media.reduced = false;
    vi.useFakeTimers();
    try {
      const { picker, dialog } = open();
      dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-24"]')!.click();
      dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-28"]')!.click();
      fireEvent.pointerDown(dialog.querySelector('[data-mk-day="2026-11-12"]')!);
      vi.advanceTimersByTime(2000);
      expect(picker.isOpen).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  test('reopening shows the range month and drops a half-picked range', () => {
    const { root, picker, dialog } = open({ value: { start: '2026-11-23', end: '2026-11-26' } });
    dialog.querySelector<HTMLButtonElement>('[data-mk-range-next]')!.click();
    dialog.querySelector<HTMLButtonElement>('[data-mk-range-next]')!.click();
    dialog.querySelector<HTMLButtonElement>('[data-mk-day="2027-01-12"]')!.click();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(picker.isOpen).toBe(false);
    root.querySelector<HTMLButtonElement>('button[data-mk-range-button]')!.click();
    expect(dialog.querySelector('[data-mk-anchor]')).toBeNull();
    expect(dialog.querySelector('[data-mk-day="2026-11-23"]')!.hasAttribute('data-mk-range-start')).toBe(true);
    expect(document.activeElement).toBe(dialog.querySelector('[data-mk-day="2026-11-23"]'));
  });
});
