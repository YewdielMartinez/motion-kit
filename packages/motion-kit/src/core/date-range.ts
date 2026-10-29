import { addDays, dayKey, sameDay, toDate, type DateInput } from './dates';

/*
 * Date ranges on local days (range-calendar, date-range-picker): reading a
 * {start, end} option, the day rules (min, max, unavailable days) and the
 * two-click pick — the first click fixes an anchor, the second closes the
 * range in either direction; crossing an unavailable day restarts at the
 * clicked day.
 */

export interface DateRange {
  start: Date;
  end: Date;
}

export interface DayRules {
  min?: Date | null;
  max?: Date | null;
  isUnavailable?: (day: Date) => boolean;
}

const valid = (input: DateInput | null | undefined) => {
  if (input === null || input === undefined || input === '') return null;
  const date = toDate(input, new Date(Number.NaN));
  return Number.isNaN(date.getTime()) ? null : date;
};

/** An ordered range from {start, end} (Dates or 'YYYY-MM-DD'); null when either end is missing or unreadable. */
export function toRange(value: { start?: DateInput | null; end?: DateInput | null } | null | undefined): DateRange | null {
  if (!value) return null;
  const start = valid(value.start);
  const end = valid(value.end);
  if (!start || !end) return null;
  return start <= end ? { start, end } : { start: end, end: start };
}

export const rangeKeys = (range: DateRange) => ({ start: dayKey(range.start), end: dayKey(range.end) });

export const inRange = (day: Date, range: DateRange | null | undefined) => !!range && day >= range.start && day <= range.end;

/** Days from start to end, both included. */
export const rangeLength = (range: DateRange) =>
  Math.round((Date.UTC(range.end.getFullYear(), range.end.getMonth(), range.end.getDate()) - Date.UTC(range.start.getFullYear(), range.start.getMonth(), range.start.getDate())) / 86400000) + 1;

export function isPickable(day: Date, rules: DayRules = {}): boolean {
  if (rules.min && day < rules.min) return false;
  if (rules.max && day > rules.max) return false;
  return !rules.isUnavailable?.(day);
}

/** Every day of the range can be picked. */
export function rangeIsPickable(range: DateRange, rules: DayRules = {}): boolean {
  for (let day = range.start; day <= range.end; day = addDays(day, 1)) if (!isPickable(day, rules)) return false;
  return true;
}

/**
 * One click. Without an anchor, `day` becomes it. With one, the range closes
 * (ordered); if it would cross a day that cannot be picked, `day` becomes the
 * new anchor instead. Clicking the anchor again makes a one-day range.
 */
export function pickDay(anchor: Date | null, day: Date, rules: DayRules = {}): { anchor: Date | null; range: DateRange | null } {
  if (!anchor) return { anchor: day, range: null };
  const range = anchor <= day ? { start: anchor, end: day } : { start: day, end: anchor };
  if (!sameDay(anchor, day) && !rangeIsPickable(range, rules)) return { anchor: day, range: null };
  return { anchor: null, range };
}
