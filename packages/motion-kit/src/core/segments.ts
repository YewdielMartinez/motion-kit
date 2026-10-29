import { safeFormat } from './dates';

/*
 * Segmented date and time input, the pure part: which segments a locale shows
 * and in what order, for a date, a time or both (es: dd/mm/aaaa, 24 h and
 * "dd/mm/aaaa, HH:MM"; en-US: mm/dd/yyyy and 12 h with
 * AM/PM), each segment's limits, stepping with wrap, typing digit by digit, and
 * time values ("HH:MM[:SS]", always 24 h). core/segment-field.ts puts it on screen.
 */

export type SegmentType = 'day' | 'month' | 'year' | 'hour' | 'minute' | 'second' | 'dayPeriod';
export type SegmentValues = Partial<Record<SegmentType, number | null>>;
export type SegmentPart = { type: SegmentType } | { literal: string };

export interface TimeValue {
  hour: number;
  minute: number;
  second: number;
}

/** 0 = a.m., 1 = p.m. */
export type DayPeriod = 0 | 1;

/** Whether the locale writes 12-hour times. */
export function defaultHour12(locale: string): boolean {
  const options = safeFormat(locale, { hour: 'numeric' }).resolvedOptions() as Intl.ResolvedDateTimeFormatOptions & { hourCycle?: string };
  if (options.hourCycle) return options.hourCycle === 'h11' || options.hourCycle === 'h12';
  return Boolean(options.hour12);
}

const KNOWN = new Set<string>(['day', 'month', 'year', 'hour', 'minute', 'second', 'dayPeriod']);

/** Segments and the text between them, in the locale's order. */
export function segmentLayout(kind: 'date' | 'time' | 'datetime', locale: string, { hour12, seconds = false }: { hour12?: boolean; seconds?: boolean } = {}): SegmentPart[] {
  const twelve = hour12 ?? defaultHour12(locale);
  const date: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
  const time: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}), hourCycle: twelve ? 'h12' : 'h23' };
  // Date and time together: the locale's own order and joint ("23/11/2026, 13:05").
  const format = safeFormat(locale, kind === 'date' ? date : kind === 'time' ? time : { ...date, ...time });
  const parts: SegmentPart[] = [];
  for (const part of format.formatToParts(new Date(2026, 10, 23, 13, 5, 9))) {
    if (KNOWN.has(part.type)) parts.push({ type: part.type as SegmentType });
    else if (part.type === 'literal') {
      // Some engines spell a narrow no-break space before AM/PM; a plain space reads the same.
      const literal = part.value.replace(/[  ]/g, ' ');
      const last = parts[parts.length - 1];
      if (last && 'literal' in last) last.literal += literal;
      else parts.push({ literal });
    }
  }
  // Leading or trailing text (a comma, a space) belongs to no segment.
  while (parts.length && 'literal' in parts[0]!) parts.shift();
  while (parts.length && 'literal' in parts[parts.length - 1]!) parts.pop();
  return parts;
}

/** The locale's words for a.m. and p.m. */
export function dayPeriods(locale: string): [string, string] {
  const format = safeFormat(locale, { hour: 'numeric', hourCycle: 'h12' });
  const read = (hour: number) =>
    format.formatToParts(new Date(2026, 0, 1, hour)).find((part) => part.type === 'dayPeriod')?.value.replace(/[  ]/g, ' ') ?? (hour < 12 ? 'AM' : 'PM');
  return [read(1), read(13)];
}

export const daysIn = (year: number, month: number) => {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, 0);
  return date.getDate();
};

/** [min, max] of a segment. */
export function segmentLimits(type: SegmentType, hour12 = false): [number, number] {
  switch (type) {
    case 'day':
      return [1, 31];
    case 'month':
      return [1, 12];
    case 'year':
      return [1, 9999];
    case 'hour':
      return hour12 ? [1, 12] : [0, 23];
    case 'minute':
    case 'second':
      return [0, 59];
    default:
      return [0, 1];
  }
}

/** A bigger jump for PageUp / PageDown. */
export const BIG_STEP: Record<SegmentType, number> = { day: 7, month: 3, year: 5, hour: 3, minute: 15, second: 15, dayPeriod: 1 };

/**
 * `value` moved by `delta` with wrap. Steps above 1 land on multiples of the
 * step (09:32 + 15 → 09:45). An empty segment starts at its minimum (or its
 * maximum when going down).
 */
export function stepSegment(value: number | null, delta: number, [min, max]: [number, number], step = 1): number {
  if (value === null) return delta >= 0 ? min : max - ((max - min) % Math.max(1, step));
  const size = max - min + 1;
  let next: number;
  if (step > 1 && Math.abs(delta) === step && (value - min) % step !== 0) {
    next = delta > 0 ? Math.ceil((value - min) / step) * step + min : Math.floor((value - min) / step) * step + min;
  } else next = value + delta;
  return ((((next - min) % size) + size) % size) + min;
}

export interface Typed {
  /** Digits kept for the next key ('' when the segment is done). */
  buffer: string;
  /** The value to show, or null while the digits typed so far are below the minimum (a leading 0). */
  value: number | null;
  /** The segment is full: focus moves on. */
  done: boolean;
}

/** One digit typed into a segment that already holds `buffer`. */
export function typeDigit(buffer: string, digit: string, [min, max]: [number, number]): Typed {
  const width = String(max).length;
  let text = buffer + digit;
  if (Number(text) > max || text.length > width) text = digit;
  const value = Number(text);
  const done = text.length >= width || value * 10 > max;
  return { buffer: done ? '' : text, value: value < min ? null : value, done };
}

export function formatSegment(type: SegmentType, value: number, periods: [string, string] = ['AM', 'PM']): string {
  if (type === 'dayPeriod') return periods[value ? 1 : 0];
  return String(value).padStart(type === 'year' ? 4 : 2, '0');
}

/** "09:30", "9:30:15" → the time; null when it is not one. */
export function parseTime(text: string | null | undefined): TimeValue | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec((text ?? '').trim());
  if (!match) return null;
  const [hour, minute, second] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  if (hour > 23 || minute > 59 || second > 59) return null;
  return { hour, minute, second };
}

const two = (n: number) => String(n).padStart(2, '0');

/** "HH:MM", or "HH:MM:SS" with `seconds`. */
export const formatTime = (time: TimeValue, seconds = false) => `${two(time.hour)}:${two(time.minute)}${seconds ? `:${two(time.second)}` : ''}`;

/** Minutes since midnight (seconds as a fraction), to compare times. */
export const timeMinutes = (time: TimeValue) => time.hour * 60 + time.minute + time.second / 60;

/** 24 h → 12 h with its period (0 → 12 a.m., 13 → 1 p.m.). */
export const to12 = (hour: number): { hour: number; period: DayPeriod } => ({ hour: hour % 12 || 12, period: hour >= 12 ? 1 : 0 });

/** 12 h and its period → 24 h. */
export const to24 = (hour: number, period: number) => (hour % 12) + (period ? 12 : 0);
