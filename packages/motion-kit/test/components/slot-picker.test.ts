import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSlotPicker } from '../../src/components/slot-picker/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

const MARKUP = `<form><div class="mk-slot-picker">
  <div class="mk-slot-picker__calendar">
    <h3 data-mk-slot-title>Mes</h3>
    <button type="button" data-mk-slot-prev>←</button>
    <button type="button" data-mk-slot-next>→</button>
    <div data-mk-slot-days></div>
  </div>
  <div class="mk-slot-picker__panel">
    <p data-mk-slot-heading></p>
    <div data-mk-slot-times></div>
    <input type="hidden" name="cita" value="" data-mk-slot-value>
  </div>
</div></form>`;

const setup = (options = {}) => {
  const root = mount(MARKUP).querySelector<HTMLElement>('.mk-slot-picker')!;
  const instance = createSlotPicker(root, { date: '2026-10-23', min: '2026-10-05', closedDays: [0], slots: ['09:00', '10:30', '16:00'], ...options });
  return { root, instance, days: root.querySelector<HTMLElement>('[data-mk-slot-days]')!, times: root.querySelector<HTMLElement>('[data-mk-slot-times]')! };
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('slot-picker', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount(MARKUP).querySelector<HTMLElement>('.mk-slot-picker')!;
      const before = root.outerHTML;
      const instance = createSlotPicker(root, { slots: ['09:00'] });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.selectDate(new Date());
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('renders the month with disabled days before min and on closed weekdays', () => {
    media.reduced = true;
    const { root, days } = setup();
    expect(root.querySelector('[data-mk-slot-title]')!.textContent).toBe('Octubre de 2026');
    expect(days.querySelectorAll('[data-mk-slot-day]')).toHaveLength(31);
    expect(days.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-04"]')!.disabled).toBe(true);
    expect(days.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-11"]')!.disabled).toBe(true);
    expect(days.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-12"]')!.disabled).toBe(false);
    // All of September is before min: no going back; October onwards is open.
    expect(root.querySelector<HTMLButtonElement>('[data-mk-slot-prev]')!.disabled).toBe(true);
    expect(root.querySelector<HTMLButtonElement>('[data-mk-slot-next]')!.disabled).toBe(false);
  });

  test('a day shows its times as radios; a time completes the value', () => {
    // This scenario starts without a selected date, so its month follows today.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 20, 12));
    media.reduced = true;
    const onChange = vi.fn();
    const { root, days, times } = setup({ date: undefined, onChange });
    expect(times.querySelector('.mk-slot-picker__note')).not.toBeNull();
    days.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-20"]')!.click();
    expect(root.querySelector('[data-mk-slot-heading]')!.hasAttribute('data-mk-shown')).toBe(true);
    const radios = times.querySelectorAll('[role="radio"]');
    expect(radios).toHaveLength(3);
    expect(times.getAttribute('role')).toBe('radiogroup');
    const input = root.querySelector<HTMLInputElement>('[data-mk-slot-value]')!;
    const changed = vi.fn();
    input.addEventListener('change', changed);
    times.querySelector<HTMLButtonElement>('[data-mk-slot-time="10:30"]')!.click();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ key: '2026-10-20', time: '10:30', value: '2026-10-20T10:30' }));
    expect(input.value).toBe('2026-10-20T10:30');
    expect(changed).toHaveBeenCalled();
    expect(times.querySelector('[data-mk-slot-time="10:30"]')!.getAttribute('aria-checked')).toBe('true');
  });

  test('changing day clears the time; disabled days are ignored', () => {
    media.reduced = true;
    const { instance, days } = setup({ value: '2026-10-23T16:00' });
    expect(instance.value).toBe('2026-10-23T16:00');
    days.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-24"]')!.click();
    expect(instance.time).toBeNull();
    instance.selectDate('2026-10-11');
    expect(instance.date!.getDate()).toBe(24);
  });

  test('maps, functions and promises feed the times; a stale answer never wins', async () => {
    media.reduced = true;
    const { instance, times } = setup({ slots: { '2026-10-23': ['08:00'] } });
    expect(times.querySelectorAll('[role="radio"]')).toHaveLength(1);
    let release: (list: string[]) => void = () => {};
    instance.setSlots((day: Date) => (day.getDate() === 26 ? new Promise<string[]>((r) => { release = r; }) : Promise.resolve(['12:00', '13:00'])));
    await flush();
    expect(times.querySelectorAll('[role="radio"]')).toHaveLength(2);
    instance.selectDate('2026-10-26');
    expect(times.getAttribute('aria-busy')).toBe('true');
    instance.selectDate('2026-10-27');
    await flush();
    release(['07:00', '07:30', '08:00']);
    await flush();
    expect(times.querySelectorAll('[role="radio"]')).toHaveLength(2);
    expect(times.hasAttribute('aria-busy')).toBe(false);
  });

  test('arrow keys move through the days and through the times', () => {
    media.reduced = true;
    const { days, times, instance } = setup();
    const day = days.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-23"]')!;
    day.focus();
    day.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-mk-slot-day')).toBe('2026-10-24');
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-mk-slot-day')).toBe('2026-11-24');
    const first = times.querySelector<HTMLButtonElement>('[data-mk-slot-time="09:00"]')!;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(instance.time).toBe('10:30');
    expect(document.activeElement?.getAttribute('data-mk-slot-time')).toBe('10:30');
  });

  test('JSON text options from data attributes work', () => {
    media.reduced = true;
    const root = mount(MARKUP).querySelector<HTMLElement>('.mk-slot-picker')!;
    const instance = createSlotPicker(root, { date: '2026-10-23', slots: '["09:00","09:30"]' as unknown as string[], closedDays: '[6]' as unknown as number[] });
    expect(root.querySelectorAll('[role="radio"]')).toHaveLength(2);
    expect(root.querySelector<HTMLButtonElement>('[data-mk-slot-day="2026-10-24"]')!.disabled).toBe(true);
    instance.destroy();
  });
});
