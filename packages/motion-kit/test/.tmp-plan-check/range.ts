/*
 * Date ranges for range-calendar and date-range-picker: the two-click pick, the
 * days a range covers, and which days can be picked (min, max, unavailable).
 * Days are local dates (core/dates.ts); ranges are inclusive.
 */
import { addDays, dayKey, startOfDay, toDate, type DateInput } from '../../src/core/dates';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface DayRules {
  min?: Date | null;
  max?: Date | null;
  /** Days that cannot be picked (and that a range cannot cross). */
  isUnavailable?: (day: Date) => boolean;
}

/** {start, end} from Date / "YYYY-MM-DD" (either order), or null. */
export function toRange(input: { start?: DateInput | null; end?: DateInput | null } | null | undefined): DateRange | null {
  if (!input?.start || !input.end) return null;
  const a = toDate(input.start);
  const b = toDate(input.end);
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

export const rangeKeys = (range: DateRange) => ({ start: dayKey(range.start), end: dayKey(range.end) });

export const inRange = (day: Date, range: DateRange | null) => !!range && day >= range.start && day <= range.end;

export function isPickable(day: Date, rules: DayRules = {}): boolean {
  const d = startOfDay(day);
  if (rules.min && d < startOfDay(rules.min)) return false;
  if (rules.max && d > startOfDay(rules.max)) return false;
  return !rules.isUnavailable?.(d);
}

/** True when every day from start to end can be picked. */
export function rangeIsPickable(range: DateRange, rules: DayRules = {}): boolean {
  for (let day = range.start; day <= range.end; day = addDays(day, 1)) if (!isPickable(day, rules)) return false;
  return true;
}

/**
 * One click of a two-click pick. Without an anchor the day becomes the anchor;
 * with one, the range closes (ordered) and the anchor clears. A range that would
 * cross an unavailable day restarts the pick at the clicked day.
 */
export function pickDay(anchor: Date | null, day: Date, rules: DayRules = {}): { anchor: Date | null; range: DateRange | null } {
  const d = startOfDay(day);
  if (!isPickable(d, rules)) return { anchor, range: null };
  if (!anchor) return { anchor: d, range: null };
  const range = d < anchor ? { start: d, end: anchor } : { start: anchor, end: d };
  if (!rangeIsPickable(range, rules)) return { anchor: d, range: null };
  return { anchor: null, range };
}

/** Length of a range in days (inclusive): 23 → 25 Nov is 3. */
export const rangeLength = (range: DateRange) => Math.round((range.end.getTime() - range.start.getTime()) / 86_400_000) + 1;
