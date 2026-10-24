import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createCalendar, type CalendarEvent } from '../../src/components/calendar/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const MARKUP = `<div class="mk-calendar">
  <div class="mk-calendar__header">
    <h3 data-mk-calendar-title>Calendario</h3>
    <button type="button" data-mk-calendar-view="month">Mes</button>
    <button type="button" data-mk-calendar-view="week">Semana</button>
    <button type="button" data-mk-calendar-prev>←</button>
    <button type="button" data-mk-calendar-today>Hoy</button>
    <button type="button" data-mk-calendar-next>→</button>
  </div>
  <div data-mk-calendar-grid></div>
</div>`;

const EVENTS: CalendarEvent[] = [
  { id: 1, title: 'Ana', start: '2026-10-23T09:00', status: 'done' },
  { id: 2, title: 'Luis', start: '2026-10-23T11:00' },
  { id: 3, title: 'Eva', start: '2026-10-23T12:00' },
  { id: 4, title: 'Mar', start: '2026-10-23T15:30', status: 'cancelled' },
  { id: 5, title: 'Viaje', start: '2026-10-28', end: '2026-10-30', allDay: true },
];

const setup = (options = {}) => {
  const root = mount(MARKUP).firstElementChild as HTMLElement;
  const instance = createCalendar(root, { date: '2026-10-23', today: '2026-10-23', firstDay: 0, events: EVENTS, ...options });
  return { root, instance, grid: root.querySelector<HTMLElement>('[data-mk-calendar-grid]')! };
};

describe('calendar', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount(MARKUP).firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createCalendar(root, { date: '2026-10-23', events: EVENTS });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.next();
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('without a grid it is inert', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const instance = createCalendar(root);
    expect(root.hasAttribute('data-mk-ready')).toBe(false);
    expect(() => { instance.next(); instance.destroy(); }).not.toThrow();
  });

  test('renders the month as an ARIA grid with today, outside days and a title', () => {
    media.reduced = true;
    const { root, grid } = setup();
    expect(grid.getAttribute('role')).toBe('grid');
    expect(root.querySelector('[data-mk-calendar-title]')!.textContent).toBe('Octubre de 2026');
    const days = grid.querySelectorAll('.mk-calendar__day');
    expect(days).toHaveLength(35);
    expect(grid.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    expect(days[0].getAttribute('data-mk-date')).toBe('2026-09-27');
    expect(days[0].hasAttribute('data-outside')).toBe(true);
    const today = grid.querySelector('[data-mk-date="2026-10-23"]')!;
    expect(today.hasAttribute('data-today')).toBe(true);
    expect(today.querySelector('.mk-calendar__number')!.getAttribute('aria-current')).toBe('date');
    expect(grid.querySelectorAll('[data-mk-day][tabindex="0"]')).toHaveLength(1);
  });

  test('places events, caps them per day and spreads multi-day events', () => {
    media.reduced = true;
    const { grid } = setup({ maxEvents: 3 });
    const day = grid.querySelector('[data-mk-date="2026-10-23"]')!;
    const chips = day.querySelectorAll('.mk-calendar__event');
    expect(chips).toHaveLength(3);
    expect(chips[0].getAttribute('data-state')).toBe('done');
    expect(day.querySelector('.mk-calendar__more')!.textContent).toBe('+1 más');
    expect(day.querySelector('.mk-calendar__number')!.getAttribute('aria-label')).toMatch(/4 eventos$/);
    for (const key of ['2026-10-28', '2026-10-29', '2026-10-30']) {
      expect(grid.querySelector(`[data-mk-date="${key}"] .mk-calendar__event`)!.textContent).toContain('Viaje');
    }
    expect(grid.querySelector('[data-mk-date="2026-10-31"] .mk-calendar__event')).toBeNull();
  });

  test('prev/next/today navigate, announce the range and keep one grid', () => {
    const onNavigate = vi.fn();
    const { root, grid, instance } = setup({ onNavigate });
    const heard = vi.fn();
    root.addEventListener('mk:navigate', heard);
    root.querySelector<HTMLButtonElement>('[data-mk-calendar-next]')!.click();
    expect(root.querySelector('[data-mk-calendar-title]')!.textContent).toBe('Noviembre de 2026');
    expect(instance.date.getMonth()).toBe(10);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(grid.querySelectorAll('.mk-calendar__body:not(.mk-calendar__body--leaving)')).toHaveLength(1);
    root.querySelector<HTMLButtonElement>('[data-mk-calendar-today]')!.click();
    expect(root.querySelector('[data-mk-calendar-title]')!.textContent).toBe('Octubre de 2026');
    instance.prev();
    expect(instance.range.start.getMonth()).toBe(7);
  });

  test('a day click selects it; an event click reports the event', () => {
    media.reduced = true;
    const onSelect = vi.fn();
    const onEventClick = vi.fn();
    const { root, grid } = setup({ onSelect, onEventClick });
    const heard = vi.fn();
    root.addEventListener('mk:select', heard);
    grid.querySelector<HTMLButtonElement>('[data-mk-day="2026-10-14"]')!.click();
    expect(onSelect.mock.calls[0][0].getDate()).toBe(14);
    expect(heard.mock.calls[0][0].detail.key).toBe('2026-10-14');
    expect(grid.querySelector('[data-mk-date="2026-10-14"]')!.getAttribute('aria-selected')).toBe('true');
    grid.querySelector<HTMLButtonElement>('[data-mk-event="2"]')!.click();
    expect(onEventClick).toHaveBeenCalledWith(EVENTS[1]);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('arrow keys move the roving day; PageDown changes month', () => {
    media.reduced = true;
    const { root, grid, instance } = setup();
    const start = grid.querySelector<HTMLButtonElement>('[data-mk-day="2026-10-23"]')!;
    start.focus();
    start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-mk-day')).toBe('2026-10-24');
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-mk-day')).toBe('2026-10-31');
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
    expect(root.querySelector('[data-mk-calendar-title]')!.textContent).toBe('Noviembre de 2026');
    expect(document.activeElement?.getAttribute('data-mk-day')).toBe('2026-11-30');
    expect(instance.date.getMonth()).toBe(10);
    expect(grid.querySelectorAll('[data-mk-day][tabindex="0"]')).toHaveLength(1);
  });

  test('week view shows seven days, every event and a range title', () => {
    media.reduced = true;
    const { root, grid, instance } = setup();
    root.querySelector<HTMLButtonElement>('[data-mk-calendar-view="week"]')!.click();
    expect(instance.view).toBe('week');
    expect(grid.querySelectorAll('.mk-calendar__day')).toHaveLength(7);
    expect(grid.querySelectorAll('[data-mk-date="2026-10-23"] .mk-calendar__event')).toHaveLength(4);
    expect(root.querySelector('[data-mk-calendar-view="week"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-mk-calendar-title]')!.textContent).toMatch(/18/);
    instance.next();
    expect(instance.range.start.getDate()).toBe(25);
  });

  test('setEvents replaces the chips in place', () => {
    media.reduced = true;
    const { grid, instance } = setup();
    instance.setEvents([{ id: 'x', title: 'Nueva', start: '2026-10-02T08:00' }]);
    expect(grid.querySelectorAll('.mk-calendar__event')).toHaveLength(1);
    expect(grid.querySelector('[data-mk-date="2026-10-02"] .mk-calendar__event-title')!.textContent).toBe('Nueva');
    instance.setEvents('[{"id":"y","title":"JSON","start":"2026-10-03"}]' as unknown as CalendarEvent[]);
    expect(grid.querySelector('[data-mk-date="2026-10-03"] .mk-calendar__event-title')!.textContent).toBe('JSON');
  });
});
