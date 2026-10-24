import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import {
  addDays, addMonths, capitalize, clampFirstDay, dayKey, monthWeeks, safeFormat, sameDay, sameMonth,
  fromJson, startOfWeek, toDate, toDateTime, weekDays, weekdayNames, type DateInput,
} from '../../core/dates';
import { flowIn } from '../../motion/flow';

/*
 * Calendar (Melon Mind, section-calendar-test): month and week grids with
 * event chips. Motion from the reference: on first load the day cells flow in
 * (search-result-item-in: y −20, blur 16, .5 s) 5 ms apart and the events
 * 20 ms apart (CalendarComponent eventsSet → flowChilds). Changing month or
 * week slides the grid like Melon Mind's time slots: out −30 px / in +30 px,
 * .25 s ease-out (schedulePicker.css view transitions); the old grid leaves
 * first (.12 s) so two dense months never overlap. Keyboard: an ARIA grid
 * with a roving day button.
 */

export type CalendarView = 'month' | 'week';
export type CalendarEventStatus = 'pending' | 'done' | 'cancelled';

export interface CalendarEvent {
  id: string | number;
  title: string;
  start: DateInput;
  end?: DateInput;
  allDay?: boolean;
  status?: CalendarEventStatus;
  /** Any CSS colour for the chip. */
  color?: string;
}

export interface CalendarRange { start: Date; end: Date; view: CalendarView }

export interface CalendarLabels {
  more?: (count: number) => string;
  events?: (count: number) => string;
  status?: Partial<Record<CalendarEventStatus, string>>;
}

export interface CalendarOptions {
  /** Date the calendar opens on. */
  date?: DateInput;
  view?: CalendarView;
  /** 0 = Sunday … 6 = Saturday. */
  firstDay?: number;
  locale?: string;
  events?: CalendarEvent[];
  /** Chips per day in the month view before "+N". */
  maxEvents?: number;
  selected?: DateInput | null;
  /** Override "today" (tests, demos in another zone). */
  today?: DateInput;
  labels?: CalendarLabels;
  onSelect?: (date: Date) => void;
  onEventClick?: (event: CalendarEvent) => void;
  onNavigate?: (range: CalendarRange) => void;
}

export interface CalendarInstance extends Instance {
  next(): void;
  prev(): void;
  goToday(): void;
  setDate(date: DateInput): void;
  setView(view: CalendarView): void;
  setEvents(events: CalendarEvent[]): void;
  select(date: DateInput | null, notify?: boolean): void;
  readonly date: Date;
  readonly view: CalendarView;
  readonly selected: Date | null;
  readonly range: CalendarRange;
}

const SLIDE = 30;
const SLIDE_OUT = 0.12;
const SLIDE_GAP = 0.1;
const SLIDE_DURATION = 0.25;
const CELL_STAGGER = 0.005;
const EVENT_STAGGER = 0.02;

export function createCalendar(root: HTMLElement | null, options: CalendarOptions = {}): CalendarInstance {
  const grid = root?.querySelector<HTMLElement>('[data-mk-calendar-grid]');
  if (!root || !grid) {
    const now = toDate(null);
    return inert({
      next() {}, prev() {}, goToday() {}, setDate() {}, setView() {}, setEvents() {}, select() {},
      date: now, view: 'month' as CalendarView, selected: null, range: { start: now, end: now, view: 'month' as CalendarView },
    });
  }
  registerMotion();
  const scope = createScope();
  const ctx = gsap.context(() => {});
  scope.add(() => ctx.revert());
  const locale = options.locale ?? 'es';
  const firstDay = clampFirstDay(options.firstDay);
  const maxEvents = Number.isFinite(options.maxEvents) ? Math.max(0, Math.floor(options.maxEvents!)) : 3;
  const labels = {
    more: options.labels?.more ?? ((n: number) => `+${n} más`),
    events: options.labels?.events ?? ((n: number) => (n === 1 ? '1 evento' : `${n} eventos`)),
    status: { pending: 'pendiente', done: 'completado', cancelled: 'cancelado', ...options.labels?.status },
  };
  let date = toDate(options.date);
  let view: CalendarView = options.view === 'week' ? 'week' : 'month';
  let selected: Date | null = options.selected ? toDate(options.selected) : null;
  let focusDay: Date = selected ?? date;
  let events: CalendarEvent[] = [];
  let byDay = new Map<string, CalendarEvent[]>();
  let first = true;
  const today = () => toDate(options.today ?? null);

  const title = root.querySelector<HTMLElement>('[data-mk-calendar-title]');
  const prevButton = root.querySelector<HTMLButtonElement>('[data-mk-calendar-prev]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-mk-calendar-next]');
  const todayButton = root.querySelector<HTMLButtonElement>('[data-mk-calendar-today]');
  const viewButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-mk-calendar-view]')];

  const originalGrid = [...grid.childNodes];
  const originalTitle = title ? [...title.childNodes] : [];
  scope.add(() => {
    grid.replaceChildren(...originalGrid);
    title?.replaceChildren(...originalTitle);
  });
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(grid, 'role', 'grid');
  if (title) {
    if (!title.id) scope.attr(title, 'id', `mk-calendar-${Math.random().toString(36).slice(2, 8)}`);
    scope.attr(grid, 'aria-labelledby', title.id);
  }

  const monthTitle = safeFormat(locale, { month: 'long', year: 'numeric' });
  const rangeTitle = safeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const fullDay = safeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeFormat = safeFormat(locale, { hour: 'numeric', minute: '2-digit' });

  const index = (list: CalendarEvent[]) => {
    events = Array.isArray(list) ? list.filter((e) => e && toDateTime(e.start)) : [];
    byDay = new Map();
    const sorted = [...events].sort((a, b) => toDateTime(a.start)!.getTime() - toDateTime(b.start)!.getTime());
    for (const event of sorted) {
      const start = toDate(toDateTime(event.start)!);
      const endTime = event.end ? toDateTime(event.end) : null;
      const end = endTime && endTime > start ? toDate(endTime) : start;
      // Multi-day events show on every day they cover (at most two months).
      for (let day = start, n = 0; day <= end && n < 62; day = addDays(day, 1), n++) {
        const key = dayKey(day);
        byDay.set(key, [...(byDay.get(key) ?? []), event]);
      }
    }
  };
  index(fromJson<CalendarEvent[]>(options.events) ?? []);

  const days = () => (view === 'week' ? [weekDays(date, firstDay)] : monthWeeks(date, firstDay));
  const range = (): CalendarRange => {
    const weeks = days();
    return { start: weeks[0][0], end: weeks[weeks.length - 1][6], view };
  };
  const inRange = (day: Date) => {
    const r = range();
    return day >= r.start && day <= r.end;
  };

  const header = () => {
    const row = document.createElement('div');
    row.className = 'mk-calendar__head';
    row.setAttribute('role', 'row');
    const long = weekdayNames(locale, firstDay, 'short');
    const narrow = weekdayNames(locale, firstDay, 'narrow');
    long.forEach((name, i) => {
      const cell = document.createElement('div');
      cell.className = 'mk-calendar__weekday';
      cell.setAttribute('role', 'columnheader');
      cell.innerHTML = '<span class="mk-calendar__weekday-long"></span><span class="mk-calendar__weekday-narrow" aria-hidden="true"></span>';
      cell.firstElementChild!.textContent = name;
      cell.lastElementChild!.textContent = narrow[i];
      row.append(cell);
    });
    return row;
  };

  const chip = (event: CalendarEvent) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mk-calendar__event';
    button.dataset.mkEvent = String(event.id);
    const status = event.status ?? 'pending';
    button.dataset.state = status;
    if (event.color) button.style.setProperty('--mk-calendar-event-color', event.color);
    const start = toDateTime(event.start)!;
    const time = event.allDay ? '' : timeFormat.format(start);
    button.innerHTML = '<span class="mk-calendar__status" aria-hidden="true"></span><span class="mk-calendar__event-title"></span><span class="mk-calendar__event-time"></span>';
    button.children[1].textContent = event.title;
    button.children[2].textContent = time;
    button.setAttribute('aria-label', [event.title, time, labels.status[status]].filter(Boolean).join(', '));
    return button;
  };

  const body = () => {
    const wrap = document.createElement('div');
    wrap.className = 'mk-calendar__body';
    wrap.dataset.view = view;
    wrap.setAttribute('role', 'rowgroup');
    const now = today();
    const focusKey = dayKey(focusDay);
    for (const week of days()) {
      const row = document.createElement('div');
      row.className = 'mk-calendar__week';
      row.setAttribute('role', 'row');
      for (const day of week) {
        const key = dayKey(day);
        const cell = document.createElement('div');
        cell.className = 'mk-calendar__day';
        cell.setAttribute('role', 'gridcell');
        cell.dataset.mkDate = key;
        if (view === 'month' && !sameMonth(day, date)) cell.dataset.outside = '';
        if (sameDay(day, now)) cell.dataset.today = '';
        const isSelected = sameDay(day, selected);
        cell.setAttribute('aria-selected', String(isSelected));
        const list = byDay.get(key) ?? [];
        const number = document.createElement('button');
        number.type = 'button';
        number.className = 'mk-calendar__number';
        number.dataset.mkDay = key;
        number.textContent = view === 'week' ? `${day.getDate()}` : String(day.getDate());
        number.tabIndex = key === focusKey ? 0 : -1;
        number.setAttribute('aria-label', `${capitalize(fullDay.format(day))}${list.length ? `, ${labels.events(list.length)}` : ''}`);
        if (sameDay(day, now)) number.setAttribute('aria-current', 'date');
        cell.append(number);
        if (list.length) {
          const box = document.createElement('div');
          box.className = 'mk-calendar__events';
          const shown = view === 'week' ? list : list.slice(0, maxEvents);
          for (const event of shown) box.append(chip(event));
          if (shown.length < list.length) {
            const more = document.createElement('button');
            more.type = 'button';
            more.className = 'mk-calendar__more';
            more.dataset.mkMore = key;
            more.textContent = labels.more(list.length - shown.length);
            box.append(more);
          }
          cell.append(box);
        }
        row.append(cell);
      }
      wrap.append(row);
    }
    return wrap;
  };

  let current: HTMLElement | null = null;
  const leaving = new Set<HTMLElement>();
  scope.add(() => leaving.forEach((el) => el.remove()));

  const syncChrome = () => {
    if (title) {
      const r = range();
      let text = capitalize(monthTitle.format(date));
      if (view === 'week') {
        const format = rangeTitle as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string };
        text = format.formatRange ? format.formatRange(r.start, r.end) : `${rangeTitle.format(r.start)} – ${rangeTitle.format(r.end)}`;
      }
      title.textContent = text;
    }
    for (const button of viewButtons) {
      scope.attr(button, 'aria-pressed', String(button.dataset.mkCalendarView === view));
    }
  };

  const render = (direction: number) => {
    const next = body();
    const motion = !reduced();
    if (!current) {
      grid.replaceChildren(header(), next);
    } else if (motion && direction !== 0) {
      const old = current;
      old.style.top = `${old.offsetTop}px`;
      old.classList.add('mk-calendar__body--leaving');
      old.setAttribute('aria-hidden', 'true');
      old.querySelectorAll('button').forEach((b) => (b.tabIndex = -1));
      leaving.add(old);
      grid.append(next);
      ctx.add(() => {
        // Out, then in: two dense month grids crossfading read as noise.
        gsap.to(old, { x: -SLIDE * direction, opacity: 0, duration: SLIDE_OUT, ease: 'power1.in', onComplete: () => { old.remove(); leaving.delete(old); } });
        gsap.fromTo(next, { x: SLIDE * direction, opacity: 0 }, { x: 0, opacity: 1, duration: SLIDE_DURATION, delay: SLIDE_GAP, ease: 'power2.out', clearProps: 'transform,opacity' });
      });
    } else {
      current.replaceWith(next);
    }
    current = next;
    syncChrome();
    if (motion) {
      ctx.add(() => {
        if (first) flowIn(next, { target: '.mk-calendar__day', stagger: CELL_STAGGER });
        flowIn(next, { target: '.mk-calendar__event, .mk-calendar__more', stagger: EVENT_STAGGER, delay: first ? 0.1 : direction ? SLIDE_GAP + SLIDE_DURATION * 0.5 : 0 });
      });
    }
    first = false;
  };

  const focusButton = () => grid.querySelector<HTMLButtonElement>(`.mk-calendar__body:not(.mk-calendar__body--leaving) [data-mk-day="${dayKey(focusDay)}"]`);
  const navigate = (to: Date, focus = false) => {
    if (scope.disposed) return;
    const from = date;
    const moved = view === 'week' ? !sameDay(startOfWeek(to, firstDay), startOfWeek(from, firstDay)) : !sameMonth(to, from);
    date = to;
    focusDay = to;
    if (moved) {
      render(to > from ? 1 : -1);
      const r = range();
      options.onNavigate?.(r);
      root.dispatchEvent(new CustomEvent('mk:navigate', { bubbles: true, detail: r }));
    } else {
      grid.querySelectorAll<HTMLButtonElement>('[data-mk-day]').forEach((b) => (b.tabIndex = b.dataset.mkDay === dayKey(to) ? 0 : -1));
    }
    if (focus) focusButton()?.focus();
  };

  const select = (value: DateInput | null, notify = true) => {
    if (scope.disposed) return;
    selected = value === null ? null : toDate(value);
    grid.querySelectorAll<HTMLElement>('.mk-calendar__day').forEach((cell) => cell.setAttribute('aria-selected', String(!!selected && cell.dataset.mkDate === dayKey(selected))));
    if (selected && notify) {
      options.onSelect?.(selected);
      root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { date: selected, key: dayKey(selected) } }));
    }
  };

  scope.on(root, 'click', (e) => {
    const target = (e.target as Element).closest<HTMLElement>('button');
    if (!target || !root.contains(target) || (target as HTMLButtonElement).disabled) return;
    if (target === prevButton) navigate(view === 'week' ? addDays(date, -7) : addMonths(date, -1));
    else if (target === nextButton) navigate(view === 'week' ? addDays(date, 7) : addMonths(date, 1));
    else if (target === todayButton) navigate(today(), true);
    else if (target.dataset.mkCalendarView) setView(target.dataset.mkCalendarView as CalendarView);
    else if (target.dataset.mkEvent !== undefined) {
      const event = events.find((ev) => String(ev.id) === target.dataset.mkEvent);
      if (event) {
        options.onEventClick?.(event);
        root.dispatchEvent(new CustomEvent('mk:event', { bubbles: true, detail: { event } }));
      }
    } else if (target.dataset.mkDay || target.dataset.mkMore) {
      const day = toDate(target.dataset.mkDay ?? target.dataset.mkMore);
      focusDay = day;
      grid.querySelectorAll<HTMLButtonElement>('[data-mk-day]').forEach((b) => (b.tabIndex = b.dataset.mkDay === dayKey(day) ? 0 : -1));
      select(day);
    }
  });

  scope.on(grid, 'keydown', (e) => {
    const event = e as KeyboardEvent;
    const target = event.target as HTMLElement;
    if (!target.dataset?.mkDay) return;
    const day = toDate(target.dataset.mkDay);
    const map: Record<string, () => Date> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => startOfWeek(day, firstDay),
      End: () => addDays(startOfWeek(day, firstDay), 6),
      PageUp: () => addMonths(day, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(day, event.shiftKey ? 12 : 1),
    };
    const to = map[event.key]?.();
    if (!to) return;
    event.preventDefault();
    if (!event.key.startsWith('Page') && inRange(to)) {
      focusDay = to;
      grid.querySelectorAll<HTMLButtonElement>('[data-mk-day]').forEach((b) => (b.tabIndex = b.dataset.mkDay === dayKey(to) ? 0 : -1));
      focusButton()?.focus();
    } else navigate(to, true);
  });

  const setView = (next: CalendarView) => {
    if (scope.disposed || (next !== 'month' && next !== 'week') || next === view) return;
    view = next;
    date = focusDay;
    render(0);
    const r = range();
    options.onNavigate?.(r);
    root.dispatchEvent(new CustomEvent('mk:navigate', { bubbles: true, detail: r }));
  };

  render(0);

  return {
    next: () => navigate(view === 'week' ? addDays(date, 7) : addMonths(date, 1)),
    prev: () => navigate(view === 'week' ? addDays(date, -7) : addMonths(date, -1)),
    goToday: () => navigate(today()),
    setDate: (value) => navigate(toDate(value, date)),
    setView,
    setEvents(list) {
      if (scope.disposed) return;
      const hadFocus = grid.contains(document.activeElement);
      index(fromJson<CalendarEvent[]>(list) ?? []);
      const fresh = body();
      current?.replaceWith(fresh);
      current = fresh;
      if (hadFocus) focusButton()?.focus();
    },
    select,
    get date() { return date; },
    get view() { return view; },
    get selected() { return selected; },
    get range() { return range(); },
    destroy: () => scope.dispose(),
  };
}
