import { describe, expect, test } from 'vitest';
import { dayKey } from '../src/core/dates';
import { inRange, isPickable, pickDay, rangeIsPickable, rangeKeys, rangeLength, toRange } from '../src/core/date-range';

const d = (key: string) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)));

describe('date ranges', () => {
  test('toRange orders and validates; keys, length, membership', () => {
    expect(toRange(null)).toBeNull();
    expect(toRange({ start: '2026-11-20', end: '' })).toBeNull();
    expect(toRange({ start: 'mañana', end: '2026-11-20' })).toBeNull();
    const range = toRange({ start: '2026-11-20', end: '2026-11-17' })!;
    expect(rangeKeys(range)).toEqual({ start: '2026-11-17', end: '2026-11-20' });
    expect(rangeLength(range)).toBe(4);
    expect(rangeLength(toRange({ start: '2026-03-28', end: '2026-03-30' })!)).toBe(3);
    expect([inRange(d('2026-11-17'), range), inRange(d('2026-11-21'), range), inRange(d('2026-11-18'), null)]).toEqual([true, false, false]);
  });

  test('rules: min, max and unavailable days', () => {
    const rules = { min: d('2026-11-05'), max: d('2026-11-25'), isUnavailable: (day: Date) => dayKey(day) === '2026-11-15' };
    expect(['2026-11-04', '2026-11-05', '2026-11-15', '2026-11-25', '2026-11-26'].map((k) => isPickable(d(k), rules))).toEqual([false, true, false, true, false]);
    expect(rangeIsPickable(toRange({ start: '2026-11-10', end: '2026-11-14' })!, rules)).toBe(true);
    expect(rangeIsPickable(toRange({ start: '2026-11-10', end: '2026-11-16' })!, rules)).toBe(false);
  });

  test('two-click pick: either direction, same day, crossing restarts', () => {
    const rules = { isUnavailable: (day: Date) => dayKey(day) === '2026-11-15' };
    expect(pickDay(null, d('2026-11-20'))).toEqual({ anchor: d('2026-11-20'), range: null });
    expect(pickDay(d('2026-11-20'), d('2026-11-17'))).toEqual({ anchor: null, range: { start: d('2026-11-17'), end: d('2026-11-20') } });
    expect(pickDay(d('2026-11-20'), d('2026-11-20'))).toEqual({ anchor: null, range: { start: d('2026-11-20'), end: d('2026-11-20') } });
    expect(pickDay(d('2026-11-10'), d('2026-11-20'), rules)).toEqual({ anchor: d('2026-11-20'), range: null });
  });
});
