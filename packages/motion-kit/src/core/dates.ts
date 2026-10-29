/*
 * Calendar date helpers on local dates (no time zone maths): the calendar and
 * slot-picker components share them. Days are compared by their YYYY-MM-DD key.
 */

export type DateInput = Date | string | number;

/** Local midnight of a date; "2026-10-23" is read as a local day, not UTC. */
export function toDate(input: DateInput | null | undefined, fallback = new Date()): Date {
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? startOfDay(fallback) : startOfDay(input);
  if (typeof input === 'string') {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  }
  if (typeof input === 'string' || typeof input === 'number') {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) return startOfDay(parsed);
  }
  return startOfDay(fallback);
}

/** A full date-time (events keep their hour). */
export function toDateTime(input: DateInput): Date | null {
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) return toDate(input);
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Same day number in another month, clamped to that month's length (Jan 31 + 1 → Feb 28/29). */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), last));
}

export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export function startOfWeek(date: Date, firstDay = 0): Date {
  const shift = (date.getDay() - firstDay + 7) % 7;
  return addDays(startOfDay(date), -shift);
}

export const sameDay = (a: Date | null | undefined, b: Date | null | undefined) =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD of the local day. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** The weeks shown for a month: from the week of the 1st to the week of the last day (4–6 rows). */
export function monthWeeks(date: Date, firstDay = 0): Date[][] {
  const first = startOfMonth(date);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const weeks: Date[][] = [];
  for (let start = startOfWeek(first, firstDay); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }
  return weeks;
}

export const weekDays = (date: Date, firstDay = 0) => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date, firstDay), i));

/** Weekday names in display order, e.g. ["dom", "lun", …] for es with firstDay 0. */
export function weekdayNames(locale: string, firstDay = 0, width: 'long' | 'short' | 'narrow' = 'short'): string[] {
  const format = safeFormat(locale, { weekday: width });
  // 2024-09-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(2024, 8, 1 + ((firstDay + i) % 7))));
}

export function safeFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat(locale, options);
  } catch {
    return new Intl.DateTimeFormat(undefined, options);
  }
}

/** Numbers in the language of the page around `element`: "4,6" and "1204" on a Spanish page, "4.6" and "1,204" in English. */
export function numberFormat(element: Element, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const locale = element.closest('[lang]')?.getAttribute('lang') || undefined;
  try {
    return new Intl.NumberFormat(locale, options);
  } catch {
    return new Intl.NumberFormat(undefined, options);
  }
}

export const capitalize =(text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** Options given as JSON text (data-mk-* attributes through autoInit) become values. */
export function fromJson<T>(value: T | string | undefined): T | undefined {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

export const clampFirstDay =(n: unknown) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 6 ? (n as number) : 0);
