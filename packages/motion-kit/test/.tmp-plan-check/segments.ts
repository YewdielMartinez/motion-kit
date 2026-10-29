/*
 * Segmented date and time fields (time-field, date-range-picker): the order and
 * separators of the segments in a locale, their limits, stepping with wrap and
 * typing digits. Pure functions; the DOM lives in core/segment-field.ts.
 */

export type SegmentType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod';
export interface SegmentPart {
  type: SegmentType | 'literal';
  /** Separator text for a literal; empty for a segment. */
  text: string;
}
export interface SegmentLimits {
  min: number;
  max: number;
}
export interface TimeValue {
  hour: number;
  minute: number;
  second: number;
}

const TYPES = new Set<string>(['year', 'month', 'day', 'hour', 'minute', 'second', 'dayPeriod']);
// 23 Nov 2026, 13:45:30: every part differs, so formatToParts shows the real order.
const SAMPLE = new Date(2026, 10, 23, 13, 45, 30);

function format(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  try {
    return new Intl.DateTimeFormat(locale, options);
  } catch {
    return new Intl.DateTimeFormat(undefined, options);
  }
}

/** True when `locale` writes hours 1–12 with a day period (en-US), false for 0–23 (es). */
export function uses12Hours(locale: string | undefined): boolean {
  const cycle = format(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return cycle === 'h11' || cycle === 'h12';
}

/** The parts of a date (day, month, year) or time (hour, minute[, second][, dayPeriod]) field in `locale`. */
export function fieldLayout(
  locale: string | undefined,
  kind: 'date' | 'time',
  { hour12 = uses12Hours(locale), seconds = false }: { hour12?: boolean; seconds?: boolean } = {},
): SegmentPart[] {
  const options: Intl.DateTimeFormatOptions =
    kind === 'date'
      ? { year: 'numeric', month: '2-digit', day: '2-digit' }
      : { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}), hourCycle: hour12 ? 'h12' : 'h23' };
  return format(locale, options)
    .formatToParts(SAMPLE)
    .map((part) => (TYPES.has(part.type) ? { type: part.type as SegmentType, text: '' } : { type: 'literal' as const, text: part.value }));
}

export const daysIn = (year: number, month: number) => new Date(year, month, 0).getDate();

export function segmentLimits(type: SegmentType, context: { year?: number | null; month?: number | null; hour12?: boolean } = {}): SegmentLimits {
  switch (type) {
    case 'year':
      return { min: 1, max: 9999 };
    case 'month':
      return { min: 1, max: 12 };
    case 'day':
      return { min: 1, max: context.year && context.month ? daysIn(context.year, context.month) : 31 };
    case 'hour':
      return context.hour12 ? { min: 1, max: 12 } : { min: 0, max: 23 };
    case 'minute':
    case 'second':
      return { min: 0, max: 59 };
    case 'dayPeriod':
      return { min: 0, max: 1 };
  }
}

/** Arrow keys: `step` with wrap inside the limits; an empty segment starts at `start`. */
export function stepSegment(value: number | null, step: number, { min, max }: SegmentLimits, start = min): number {
  if (value === null) return start;
  const span = max - min + 1;
  return min + ((((value - min + step) % span) + span) % span);
}

/**
 * Typing a digit into a segment that already holds `buffer`. A digit that would
 * overflow starts a new number. `done` is true when no further digit can fit, so
 * focus moves to the next segment. `value` is null while the typed number is
 * still below the minimum (e.g. "0" in a month).
 */
export function typeDigit(buffer: string, digit: string, { min, max }: SegmentLimits): { buffer: string; value: number | null; done: boolean } {
  let next = `${buffer}${digit}`;
  if (Number(next) > max) next = digit;
  const value = Number(next);
  const done = value * 10 > max || next.length >= String(max).length;
  if (value < min) return { buffer: next, value: done ? min : null, done };
  return { buffer: next, value, done };
}

const pad = (n: number, size: number) => String(n).padStart(size, '0');

/** "HH:MM" or "HH:MM:SS" (24 h) → value; anything else → null. */
export function parseTime(text: string | null | undefined): TimeValue | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(text ?? '').trim());
  if (!match) return null;
  const [hour, minute, second] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  if (hour > 23 || minute > 59 || second > 59) return null;
  return { hour, minute, second };
}

export const formatTime = ({ hour, minute, second }: TimeValue, seconds = false) =>
  `${pad(hour, 2)}:${pad(minute, 2)}${seconds ? `:${pad(second, 2)}` : ''}`;

/** Minutes since midnight (compare times, check min/max). */
export const timeMinutes = ({ hour, minute, second }: TimeValue) => hour * 60 + minute + second / 60;

export const to12 = (hour: number) => ({ hour: hour % 12 || 12, period: hour < 12 ? 0 : 1 });
export const to24 = (hour: number, period: number) => (hour % 12) + (period ? 12 : 0);

/** Locale names of the two day periods, e.g. ["a. m.", "p. m."] (es) or ["AM", "PM"] (en-US). */
export function dayPeriodNames(locale: string | undefined): [string, string] {
  const f = format(locale, { hour: 'numeric', hourCycle: 'h12' });
  const name = (hour: number) => f.formatToParts(new Date(2026, 0, 1, hour)).find((p) => p.type === 'dayPeriod')?.value ?? (hour < 12 ? 'AM' : 'PM');
  return [name(9), name(21)];
}

/** Text of a segment: zero-padded number, day period name, or placeholder dashes when empty. */
export function segmentText(type: SegmentType, value: number | null, periods: [string, string] = ['AM', 'PM']): string {
  if (type === 'dayPeriod') return value === null ? '––' : periods[value]!;
  if (value === null) return type === 'year' ? '––––' : '––';
  return pad(value, type === 'year' ? 4 : 2);
}
