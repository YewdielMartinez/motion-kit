import { capitalize, safeFormat, startOfDay } from './dates';

/*
 * Relative times for timelines and feeds: "ahora", "hace 5 min", "hace 2 h",
 * "ayer", "hace 3 días", then the date ("12 nov."; with the year when it is
 * another one). dayLabel() heads groups of a day: "Hoy", "Ayer",
 * "Lunes, 12 de noviembre". everyMinute() shares one timer between every
 * component that refreshes its times.
 */

export type TimeInput = Date | string | number;

/** A date from a Date, an ISO string or a timestamp; null when unreadable. */
export function toTime(input: TimeInput | null | undefined): Date | null {
  if (input === null || input === undefined || input === '') return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    const [y, m, d] = input.trim().split('-').map(Number);
    return new Date(y!, m! - 1, d!);
  }
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Short for minutes and hours ("hace 5 min", "hace 2 h"), long for days ("hace 3 días", "ayer"). */
const relative = (locale: string, style: 'short' | 'long' = 'short') => {
  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style });
  } catch {
    return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style });
  }
};

const daysBetween = (a: Date, b: Date) => Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86_400_000);

/** "ahora", "hace 5 min", "hace 2 h", "ayer", "hace 3 días", then "12 nov." (with the year when it differs). */
export function relativeTime(date: Date, now: Date = new Date(), locale = 'es'): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  const format = relative(locale);
  if (abs < 45) return locale.startsWith('es') ? 'ahora' : format.format(0, 'second');
  if (abs < 3600) return format.format(Math.round(seconds / 60), 'minute');
  const days = daysBetween(date, now);
  if (days === 0) return format.format(Math.round(seconds / 3600), 'hour');
  if (Math.abs(days) < 7) return relative(locale, 'long').format(days, 'day');
  const sameYear = date.getFullYear() === now.getFullYear();
  return safeFormat(locale, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) }).format(date);
}

/** The full date and time, for a title or a screen reader. */
export function fullTime(date: Date, locale = 'es'): string {
  return safeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }).format(date);
}

/** "Hoy", "Ayer", "Mañana", else "Lunes, 12 de noviembre" (with the year when it differs). */
export function dayLabel(date: Date, now: Date = new Date(), locale = 'es'): string {
  const days = daysBetween(date, now);
  if (Math.abs(days) <= 1) return capitalize(relative(locale, 'long').format(days, 'day'));
  const sameYear = date.getFullYear() === now.getFullYear();
  return capitalize(safeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) }).format(date));
}

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

/** Call `fn` every minute (one shared timer); returns the function that stops it. */
export function everyMinute(fn: () => void): () => void {
  listeners.add(fn);
  timer ??= setInterval(() => listeners.forEach((listener) => listener()), 60_000);
  return () => {
    listeners.delete(fn);
    if (!listeners.size && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
