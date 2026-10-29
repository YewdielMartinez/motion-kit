import { gsap, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { dayKey, toDate, type DateInput } from '../../core/dates';
import { daysIn, formatTime, to12, to24 } from '../../core/segments';
import { createSegmentField, type SegmentValues } from '../../core/segment-field';
import { isPickable, type DayRules } from '../../core/date-range';
import { press, shake } from '../../motion/micro';
import { flowInMenu } from '../../motion/entrances';
import { createDialog } from '../dialog/engine';
import { createRangeCalendar } from '../range-calendar/engine';
import { createTimeField } from '../time-field/engine';

/*
 * Date-time picker: date and time in one segmented field, in the locale's
 * order and joint ("23/11/2026, 13:05" in Spanish; 12 h with AM/PM where the
 * locale writes it). The calendar button grows a panel out of itself (an
 * anchored dialog, like menu) whose content flows in like a menu's options: a
 * one-day calendar (range-calendar, selection: 'single'), a time field and
 * "Ahora" / "Listo". Picking a day keeps the time; changing the time keeps the
 * day; every change rolls the field's digits. Typing a complete date and time
 * checks min, max and unavailable days: out of bounds marks the field invalid,
 * says why under it and shakes once when focus leaves. onChange reports valid
 * values (and null when the field is emptied).
 */

export interface DateTimePickerOptions {
  /** A Date or 'YYYY-MM-DDTHH:MM' (local). */
  value?: DateInput | null;
  min?: DateInput | null;
  max?: DateInput | null;
  locale?: string;
  hourCycle?: 12 | 24;
  /** Arrow step of the minutes (default 5). */
  minuteStep?: number;
  firstDay?: number;
  unavailable?: string[] | ((day: Date) => boolean);
  /** Override "today" (demos, tests). */
  today?: DateInput;
  /** Accessible name of the field (default 'Fecha y hora'). */
  label?: string;
  /** Hidden input with 'YYYY-MM-DDTHH:MM'. */
  name?: string;
  disabled?: boolean;
  onChange?: (value: Date | null) => void;
}

export interface DateTimePickerInstance extends Instance {
  open(): void;
  close(): void;
  setValue(value: DateInput | null): void;
  readonly value: Date | null;
  readonly isOpen: boolean;
}

const CALENDAR_ICON =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M12 13.5v2.5l1.6 1"/></svg>';
let sequence = 0;
const pad = (n: number) => String(n).padStart(2, '0');

/** A local date-time from a Date or 'YYYY-MM-DD[T ]HH:MM[:SS]'; null when unreadable. */
export function toDateTimeValue(input: DateInput | null | undefined): Date | null {
  if (input === null || input === undefined || input === '') return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : new Date(input.getTime());
  if (typeof input === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(input.trim());
    if (match) {
      const date = new Date(2000, 0, 1);
      date.setFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
      date.setHours(Number(match[4] ?? 0), Number(match[5] ?? 0), Number(match[6] ?? 0), 0);
      return date;
    }
  }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** 'YYYY-MM-DDTHH:MM' of a local date-time (what <input type="datetime-local"> posts). */
export const dateTimeKey = (date: Date) => `${dayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

export function createDateTimePicker(root: HTMLElement | null, options: DateTimePickerOptions = {}): DateTimePickerInstance {
  if (!root) return inert({ open() {}, close() {}, setValue() {}, value: null, isOpen: false });
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });
  const uid = `mk-datetime-${++sequence}`;
  const locale = options.locale ?? root.closest('[lang]')?.getAttribute('lang') ?? 'es';
  const step = options.minuteStep && options.minuteStep > 0 ? Math.round(options.minuteStep) : 5;
  const min = toDateTimeValue(options.min);
  const max = toDateTimeValue(options.max);
  const unavailable = options.unavailable;
  const rules: DayRules = {
    isUnavailable: typeof unavailable === 'function' ? unavailable : Array.isArray(unavailable) ? (day) => unavailable.includes(dayKey(day)) : undefined,
  };
  let value: Date | null = toDateTimeValue(options.value);

  const made: Element[] = [];
  const box = document.createElement('div');
  box.dataset.mkDtField = '';
  root.append(box);
  made.push(box);
  const field = createSegmentField(box, {
    kind: 'datetime',
    locale,
    hour12: options.hourCycle ? options.hourCycle === 12 : undefined,
    steps: { minute: step },
    disabled: options.disabled,
    onChange: () => typed(),
  });
  scope.add(() => field.destroy());
  field.element.setAttribute('aria-label', options.label ?? 'Fecha y hora');
  field.element.setAttribute('aria-describedby', `${uid}-error`);
  const twelve = field.element.querySelector('[data-mk-segment="dayPeriod"]') !== null;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.mkDtButton = '';
  button.setAttribute('aria-label', 'Abrir calendario');
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  button.disabled = Boolean(options.disabled);
  button.innerHTML = CALENDAR_ICON;
  box.append(button);
  const error = document.createElement('p');
  error.id = `${uid}-error`;
  error.dataset.mkDtError = '';
  error.setAttribute('aria-live', 'polite');
  error.hidden = true;
  root.append(error);
  made.push(error);

  const dialogElement = document.createElement('dialog');
  // A class, not only an attribute: the copy that folds back into the button on close keeps classes only.
  dialogElement.className = 'mk-dialog mk-dt-popover';
  dialogElement.dataset.mkDtPopover = '';
  dialogElement.setAttribute('aria-label', 'Elegir fecha y hora');
  const calendarHost = document.createElement('div');
  calendarHost.className = 'mk-range-calendar';
  const timeRow = document.createElement('div');
  timeRow.dataset.mkDtTimeRow = '';
  const timeLabel = document.createElement('span');
  timeLabel.dataset.mkDtTimeLabel = '';
  timeLabel.textContent = 'Hora';
  const timeHost = document.createElement('div');
  timeHost.className = 'mk-time-field';
  timeRow.append(timeLabel, timeHost);
  const footer = document.createElement('div');
  footer.dataset.mkDtFooter = '';
  const now = document.createElement('button');
  now.type = 'button';
  now.dataset.mkDtNow = '';
  now.textContent = 'Ahora';
  const done = document.createElement('button');
  done.type = 'button';
  done.dataset.mkDtDone = '';
  done.dataset.mkClose = '';
  done.textContent = 'Listo';
  footer.append(now, done);
  dialogElement.append(calendarHost, timeRow, footer);
  root.append(dialogElement);
  made.push(dialogElement);
  let hidden: HTMLInputElement | null = null;
  if (options.name) {
    hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = options.name;
    root.append(hidden);
    made.push(hidden);
  }
  scope.add(() => made.forEach((node) => node.remove()));
  // Listeners on the picker hear the picker, not the calendar and time field inside its panel.
  scope.on(dialogElement, 'mk:change', (event) => event.stopPropagation());
  scope.attr(root, 'data-mk-ready', '');

  const segmentsOf = (date: Date | null): SegmentValues => {
    if (!date) return { day: null, month: null, year: null, hour: null, minute: null, dayPeriod: null };
    const hour = date.getHours();
    const clock = twelve ? to12(hour) : { hour, period: null };
    return { day: date.getDate(), month: date.getMonth() + 1, year: date.getFullYear(), hour: clock.hour, minute: date.getMinutes(), dayPeriod: clock.period };
  };
  const dateOf = (values: SegmentValues): Date | null => {
    const { day, month, year, hour, minute } = values;
    if (day == null || month == null || year == null || hour == null || minute == null || (twelve && values.dayPeriod == null)) return null;
    if (day > daysIn(year, month)) return null;
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month - 1, day);
    date.setHours(twelve ? to24(hour, values.dayPeriod!) : hour, minute, 0, 0);
    return date;
  };
  const empty = (values: SegmentValues) => Object.values(values).every((part) => part == null);

  const showError = (message: string | null) => {
    error.textContent = message ?? '';
    error.hidden = !message;
    field.invalid(Boolean(message));
  };
  const problem = (date: Date) => {
    if ((min && date < min) || (max && date > max)) return 'Fuera del rango permitido';
    if (!isPickable(toDate(date), rules)) return 'Ese día no está disponible';
    return null;
  };

  let calendarReady = false;
  /** Make `next` the value: the field (rolling), the calendar, the time field, the form; report it. */
  const commit = (next: Date | null, fill: boolean, notify = true) => {
    const same = next && value ? next.getTime() === value.getTime() : next === value;
    value = next;
    if (fill) field.setValues(segmentsOf(next), true);
    showError(null);
    if (hidden) hidden.value = next ? dateTimeKey(next) : '';
    if (calendarReady) {
      calendar.setValue(next ? { start: dayKey(next), end: dayKey(next) } : null, false);
      timeField.setValue(next ? formatTime({ hour: next.getHours(), minute: next.getMinutes(), second: 0 }) : null, true);
    }
    if (same || !notify) return;
    options.onChange?.(next ? new Date(next.getTime()) : null);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value: next ? dateTimeKey(next) : null } }));
  };

  // Typing: a complete, allowed date-time becomes the value; an emptied field reports null.
  const typed = () => {
    const values = field.values();
    if (empty(values)) return commit(null, false);
    const date = dateOf(values);
    if (!date) return showError(null);
    const why = problem(date);
    if (why) return showError(why);
    commit(date, false);
  };
  scope.on(box, 'focusout', (event) => {
    if (!box.contains((event as FocusEvent).relatedTarget as Node | null) && field.element.hasAttribute('aria-invalid')) keep(shake(box));
  });

  /** The time of day to keep when only the day is picked: the value's, else the time field's, else now (on the step). */
  const rounded = (date: Date) => {
    const result = new Date(date.getTime());
    result.setSeconds(0, 0);
    result.setMinutes(Math.round(result.getMinutes() / step) * step);
    return result;
  };
  /** Inside min and max (a day picked in the panel keeps its time unless that falls outside). */
  const clamp = (date: Date) => (min && date < min ? new Date(min.getTime()) : max && date > max ? new Date(max.getTime()) : date);
  const timeOfDay = () => {
    if (value) return { hour: value.getHours(), minute: value.getMinutes() };
    const time = timeField.value?.split(':').map(Number);
    if (time && time.length >= 2) return { hour: time[0]!, minute: time[1]! };
    const current = rounded(new Date());
    return { hour: current.getHours(), minute: current.getMinutes() };
  };

  const calendar = createRangeCalendar(calendarHost, {
    selection: 'single',
    value: value ? { start: dayKey(value), end: dayKey(value) } : null,
    firstDay: options.firstDay,
    min: min ? dayKey(min) : null,
    max: max ? dayKey(max) : null,
    unavailable: options.unavailable,
    locale,
    today: options.today,
    onChange: (range) => {
      const { hour, minute } = timeOfDay();
      const next = new Date(range.start.getTime());
      next.setHours(hour, minute, 0, 0);
      commit(clamp(next), true);
    },
  });
  scope.add(() => calendar.destroy());
  const timeField = createTimeField(timeHost, {
    value: value ? formatTime({ hour: value.getHours(), minute: value.getMinutes(), second: 0 }) : null,
    locale,
    hourCycle: options.hourCycle,
    minuteStep: step,
    label: 'Hora',
    onChange: (time) => {
      if (!time) return;
      const [hour, minute] = time.split(':').map(Number);
      const base = value ?? toDate(options.today ?? new Date());
      const next = new Date(base.getTime());
      next.setHours(hour!, minute!, 0, 0);
      commit(clamp(next), true);
    },
  });
  scope.add(() => timeField.destroy());
  calendarReady = true;

  const startDay = () => value ?? toDate(options.today ?? new Date());
  const popover = createDialog(dialogElement, {
    placement: 'anchor',
    backdrop: false,
    drag: false,
    autoResize: false,
    triggers: false,
    animateContent: false,
    onOpen: () => {
      calendar.focusDay(startDay(), false);
      // Like a menu's options: the calendar, the time and the buttons flow in while the surface grows.
      keep(flowInMenu([...dialogElement.querySelectorAll<HTMLElement>('[data-mk-range-header], [data-mk-range-month], [data-mk-dt-time-row], [data-mk-dt-footer]')]));
    },
    onClose: () => button.setAttribute('aria-expanded', 'false'),
  });
  scope.add(() => popover.destroy());

  const open = () => {
    if (options.disabled || popover.isOpen) return;
    // The calendar shows the value's month before the panel is measured and placed.
    calendar.setValue(value ? { start: dayKey(value), end: dayKey(value) } : null, false);
    calendar.focusDay(startDay(), false);
    popover.open(button);
    button.setAttribute('aria-expanded', 'true');
  };
  scope.on(button, 'click', () => {
    keep(press(button));
    if (popover.isOpen) popover.close();
    else open();
  });
  scope.on(now, 'click', () => {
    keep(press(now));
    const current = rounded(new Date());
    commit(problem(current) ? value : current, true);
    calendar.focusDay(current, false);
  });

  field.setValues(segmentsOf(value));
  if (hidden) hidden.value = value ? dateTimeKey(value) : '';

  return {
    open,
    close: () => popover.close(),
    setValue(next) {
      if (scope.disposed) return;
      commit(toDateTimeValue(next), true, false);
    },
    get value() {
      return value ? new Date(value.getTime()) : null;
    },
    get isOpen() {
      return popover.isOpen;
    },
    destroy: () => scope.dispose(),
  };
}
