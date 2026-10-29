import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { dayKey, toDate, type DateInput } from '../../core/dates';
import { daysIn } from '../../core/segments';
import { createSegmentField, type SegmentValues } from '../../core/segment-field';
import { isPickable, rangeIsPickable, rangeKeys, rangeLength, toRange, type DateRange, type DayRules } from '../../core/date-range';
import { press, shake } from '../../motion/micro';
import { flowInMenu } from '../../motion/entrances';
import { createDialog } from '../dialog/engine';
import { bandDuration, createRangeCalendar } from '../range-calendar/engine';

/*
 * Date range picker: a field group with two segmented dates (start – end, the
 * locale's order: dd/mm/aaaa in Spanish) and a calendar button. The button
 * opens a range-calendar in an anchored dialog that grows out of it (two months
 * from 680 px, one below), with optional preset chips above; like a menu's
 * options, its content flows in while the surface grows. Typing two
 * complete dates validates them: an end before the start, a day out of
 * min/max or a range crossing an unavailable day marks the field invalid,
 * explains why under it and shakes once when focus leaves. Picking in the
 * calendar fills both fields (the digits roll), keeps the popover while the
 * band draws and the end day pops, plus a moment to see them (SETTLE), then
 * folds it back into the button, which gets the focus back; touching the
 * calendar meanwhile keeps it open. onChange only reports valid ranges.
 */

export interface DateRangePreset {
  label: string;
  start: DateInput;
  end: DateInput;
}

export interface DateRangePickerOptions {
  value?: { start: DateInput; end: DateInput } | null;
  min?: DateInput | null;
  max?: DateInput | null;
  unavailable?: string[] | ((day: Date) => boolean);
  firstDay?: number;
  locale?: string;
  today?: DateInput;
  /** Accessible name of the field (default 'Fechas'). */
  label?: string;
  /** Hidden inputs name[start] and name[end] (YYYY-MM-DD). */
  name?: string;
  presets?: DateRangePreset[];
  disabled?: boolean;
  onChange?: (range: DateRange | null) => void;
}

export interface DateRangePickerInstance extends Instance {
  open(): void;
  close(): void;
  setValue(range: { start: DateInput; end: DateInput } | null): void;
  readonly value: DateRange | null;
  readonly isOpen: boolean;
}

const CALENDAR_ICON =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';

const ERRORS = {
  order: 'La fecha de fin es anterior a la de inicio',
  bounds: 'Fecha fuera del rango permitido',
  blocked: 'El rango incluye días no disponibles',
} as const;

let sequence = 0;
/** Seconds the picked range stays in view after its band has drawn, before the popover folds back. */
const SETTLE = 0.35;

/** A complete date from the segments, or null; years 0–99 stay years 0–99 (setFullYear). */
const dateOf = (values: SegmentValues): Date | null => {
  const { day, month, year } = values;
  if (day == null || month == null || year == null || day > daysIn(year, month)) return null;
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  return date;
};

const segmentsOf = (date: Date | null) => (date ? { day: date.getDate(), month: date.getMonth() + 1, year: date.getFullYear() } : { day: null, month: null, year: null });

export function createDateRangePicker(root: HTMLElement | null, options: DateRangePickerOptions = {}): DateRangePickerInstance {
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
  const uid = `mk-range-${++sequence}`;
  const locale = options.locale ?? root.closest('[lang]')?.getAttribute('lang') ?? 'es';
  const unavailable = options.unavailable;
  const rules: DayRules = {
    min: options.min ? toDate(options.min) : null,
    max: options.max ? toDate(options.max) : null,
    isUnavailable: typeof unavailable === 'function' ? unavailable : Array.isArray(unavailable) ? (day) => unavailable.includes(dayKey(day)) : undefined,
  };
  const presets = options.presets ?? [];
  let value: DateRange | null = toRange(options.value);

  const made: Element[] = [];
  const field = document.createElement('div');
  field.dataset.mkRangeField = '';
  field.setAttribute('role', 'group');
  field.setAttribute('aria-label', options.label ?? 'Fechas');
  field.setAttribute('aria-describedby', `${uid}-error`);
  root.append(field);
  made.push(field);

  const which = (suffix: string) => ({ day: `día ${suffix}`, month: `mes ${suffix}`, year: `año ${suffix}` });
  const startField = createSegmentField(field, { kind: 'date', locale, labels: which('de inicio'), disabled: options.disabled, onChange: () => typed() });
  startField.element.setAttribute('data-mk-range-start', '');
  startField.element.setAttribute('aria-label', 'Fecha de inicio');
  const dash = document.createElement('span');
  dash.dataset.mkRangeDash = '';
  dash.setAttribute('aria-hidden', 'true');
  dash.textContent = '–';
  field.append(dash);
  const endField = createSegmentField(field, { kind: 'date', locale, labels: which('de fin'), disabled: options.disabled, onChange: () => typed() });
  endField.element.setAttribute('data-mk-range-end', '');
  endField.element.setAttribute('aria-label', 'Fecha de fin');
  scope.add(() => {
    startField.destroy();
    endField.destroy();
  });
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.mkRangeButton = '';
  button.setAttribute('aria-label', 'Abrir calendario');
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  button.disabled = Boolean(options.disabled);
  button.innerHTML = CALENDAR_ICON;
  field.append(button);

  const error = document.createElement('p');
  error.dataset.mkRangeError = '';
  error.id = `${uid}-error`;
  error.setAttribute('aria-live', 'polite');
  error.hidden = true;
  root.append(error);
  made.push(error);

  const dialogElement = document.createElement('dialog');
  // A class, not only an attribute: the copy that folds back into the button on close keeps classes only.
  dialogElement.className = 'mk-dialog mk-range-popover';
  dialogElement.dataset.mkRangePopover = '';
  dialogElement.setAttribute('aria-label', 'Elegir fechas');
  const presetsHost = document.createElement('div');
  presetsHost.dataset.mkRangePresets = '';
  presetsHost.setAttribute('role', 'group');
  presetsHost.setAttribute('aria-label', 'Atajos');
  presets.forEach((preset, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.dataset.mkRangePreset = '';
    chip.dataset.mkIndex = String(index);
    chip.textContent = preset.label;
    presetsHost.append(chip);
  });
  const calendarHost = document.createElement('div');
  calendarHost.className = 'mk-range-calendar';
  if (presets.length) dialogElement.append(presetsHost);
  dialogElement.append(calendarHost);
  root.append(dialogElement);
  made.push(dialogElement);

  let hiddenStart: HTMLInputElement | null = null;
  let hiddenEnd: HTMLInputElement | null = null;
  if (options.name) {
    const hiddenInput = (key: 'start' | 'end') => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = `${options.name}[${key}]`;
      root.append(input);
      made.push(input);
      return input;
    };
    hiddenStart = hiddenInput('start');
    hiddenEnd = hiddenInput('end');
  }
  scope.add(() => made.forEach((node) => node.remove()));
  // Listeners on the picker hear the picker, not the calendar inside its popover.
  scope.on(dialogElement, 'mk:change', (event) => event.stopPropagation());
  scope.attr(root, 'data-mk-ready', '');

  const showError = (code: keyof typeof ERRORS | null) => {
    error.textContent = code ? ERRORS[code] : '';
    error.hidden = !code;
    if (code) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  };

  const check = (range: DateRange): keyof typeof ERRORS | null => {
    if (range.end < range.start) return 'order';
    const bounds = { min: rules.min, max: rules.max };
    if (!isPickable(range.start, bounds) || !isPickable(range.end, bounds)) return 'bounds';
    if (!rangeIsPickable(range, rules)) return 'blocked';
    return null;
  };

  const writeHidden = () => {
    if (hiddenStart) hiddenStart.value = value ? dayKey(value.start) : '';
    if (hiddenEnd) hiddenEnd.value = value ? dayKey(value.end) : '';
  };

  let calendarReady = false;
  const commit = (range: DateRange | null, fill: boolean) => {
    const same = range && value ? dayKey(range.start) === dayKey(value.start) && dayKey(range.end) === dayKey(value.end) : range === value;
    value = range;
    if (fill) {
      startField.setValues(segmentsOf(range?.start ?? null), true);
      endField.setValues(segmentsOf(range?.end ?? null), true);
      showError(null);
    }
    writeHidden();
    if (same) return;
    if (calendarReady) calendar.setValue(range ? rangeKeys(range) : null, false);
    options.onChange?.(range ? { ...range } : null);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: range ? { ...rangeKeys(range), length: rangeLength(range) } : null }));
  };

  // Typing: validate as soon as both dates are complete; report only a new valid range.
  const typed = () => {
    const start = dateOf(startField.values());
    const end = dateOf(endField.values());
    if (!start || !end) return showError(null);
    const range = { start, end };
    const code = check(range);
    showError(code);
    if (code) return;
    commit(range, false);
  };
  // The shake waits until focus leaves the field, so it never fires mid-typing.
  scope.on(field, 'focusout', (event) => {
    if (!field.contains((event as FocusEvent).relatedTarget as Node | null) && field.hasAttribute('aria-invalid')) keep(shake(field));
  });

  const wide = typeof matchMedia === 'function' && matchMedia('(min-width: 680px)').matches;
  const calendar = createRangeCalendar(calendarHost, {
    value: value ? rangeKeys(value) : null,
    visibleMonths: wide ? 2 : 1,
    firstDay: options.firstDay,
    min: options.min,
    max: options.max,
    unavailable: options.unavailable,
    locale,
    today: options.today,
    onChange: (range) => {
      commit(range, true);
      cancelClose();
      if (reduced()) return popover.close();
      // The band draws and the end day pops; the range stays in view a moment, then the panel folds back.
      closing = setTimeout(() => {
        closing = undefined;
        popover.close();
      }, (bandDuration(rangeLength(range)) + SETTLE) * 1000);
    },
  });
  calendarReady = true;
  scope.add(() => calendar.destroy());

  let closing: ReturnType<typeof setTimeout> | undefined;
  const cancelClose = () => {
    clearTimeout(closing);
    closing = undefined;
  };
  scope.add(cancelClose);
  // Touching the calendar again while a picked range settles keeps the popover open (capture: before a pick).
  scope.on(dialogElement, 'pointerdown', cancelClose, true);
  scope.on(dialogElement, 'keydown', cancelClose, true);
  const startDay = () => value?.start ?? options.today ?? new Date();

  const popover = createDialog(dialogElement, {
    placement: 'anchor',
    backdrop: false,
    drag: false,
    autoResize: false,
    triggers: false,
    animateContent: false,
    onOpen: () => {
      calendar.focusDay(startDay(), false);
      // Like a menu's options: the presets, the header and the months flow in while the surface grows.
      keep(flowInMenu([...dialogElement.querySelectorAll<HTMLElement>('[data-mk-range-presets], [data-mk-range-header], [data-mk-range-month]')]));
    },
    onClose: () => {
      cancelClose();
      button.setAttribute('aria-expanded', 'false');
    },
  });
  scope.add(() => popover.destroy());

  const open = () => {
    if (options.disabled || popover.isOpen) return;
    // The calendar shows the range (or today) before the panel is measured and placed; a half-picked range is dropped.
    calendar.setValue(value ? rangeKeys(value) : null, false);
    calendar.focusDay(startDay(), false);
    popover.open(button);
    button.setAttribute('aria-expanded', 'true');
  };
  scope.on(button, 'click', () => {
    keep(press(button));
    if (popover.isOpen) popover.close();
    else open();
  });
  // Presets: commit, show it in the calendar, close.
  scope.on(presetsHost, 'click', (event) => {
    const chip = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-mk-range-preset]');
    if (!chip) return;
    const chosen = toRange(presets[Number(chip.dataset.mkIndex)]);
    if (!chosen) return;
    keep(press(chip));
    commit(chosen, true);
    popover.close();
  });
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  startField.setValues(segmentsOf(value?.start ?? null));
  endField.setValues(segmentsOf(value?.end ?? null));
  writeHidden();

  return {
    open,
    close: () => popover.close(),
    setValue(next) {
      if (scope.disposed) return;
      const range = toRange(next);
      const same = range && value ? dayKey(range.start) === dayKey(value.start) && dayKey(range.end) === dayKey(value.end) : range === value;
      value = range;
      startField.setValues(segmentsOf(range?.start ?? null), true);
      endField.setValues(segmentsOf(range?.end ?? null), true);
      showError(null);
      writeHidden();
      if (!same) calendar.setValue(range ? rangeKeys(range) : null, false);
    },
    get value() {
      return value ? { ...value } : null;
    },
    get isOpen() {
      return popover.isOpen;
    },
    destroy: () => scope.dispose(),
  };
}
