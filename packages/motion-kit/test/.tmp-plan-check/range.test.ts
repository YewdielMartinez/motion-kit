import { describe, expect, test } from 'vitest';
import { dayKey, toDate } from '../../src/core/dates';
import { inRange, isPickable, pickDay, rangeIsPickable, rangeKeys, rangeLength, toRange } from './range';

const d = (key: string) => toDate(key);

describe('date ranges', () => {
  test('two clicks make an ordered, inclusive range', () => {
    let state = pickDay(null, d('2026-11-20'));
    expect(state.range).toBeNull();
    expect(dayKey(state.anchor!)).toBe('2026-11-20');
    state = pickDay(state.anchor, d('2026-11-17'));
    expect(state.anchor).toBeNull();
    expect(rangeKeys(state.range!)).toEqual({ start: '2026-11-17', end: '2026-11-20' });
    expect(rangeLength(state.range!)).toBe(4);
    expect(rangeLength({ start: d('2026-10-24'), end: d('2026-10-26') })).toBe(3);
  });

  test('min, max and unavailable days', () => {
    const rules = { min: d('2026-11-05'), max: d('2026-11-28'), isUnavailable: (day: Date) => dayKey(day) === '2026-11-15' };
    expect(isPickable(d('2026-11-04'), rules)).toBe(false);
    expect(isPickable(d('2026-11-29'), rules)).toBe(false);
    expect(isPickable(d('2026-11-15'), rules)).toBe(false);
    expect(isPickable(d('2026-11-16'), rules)).toBe(true);
    expect(pickDay(null, d('2026-11-15'), rules)).toEqual({ anchor: null, range: null });
    expect(rangeIsPickable({ start: d('2026-11-10'), end: d('2026-11-20') }, rules)).toBe(false);
    // Crossing the 15th restarts the pick at the clicked day.
    const crossing = pickDay(d('2026-11-10'), d('2026-11-20'), rules);
    expect(crossing.range).toBeNull();
    expect(dayKey(crossing.anchor!)).toBe('2026-11-20');
  });

  test('toRange orders its ends; inRange is inclusive', () => {
    const range = toRange({ start: '2026-11-20', end: '2026-11-17' })!;
    expect(rangeKeys(range)).toEqual({ start: '2026-11-17', end: '2026-11-20' });
    expect(toRange({ start: '2026-11-20' })).toBeNull();
    expect(inRange(d('2026-11-17'), range)).toBe(true);
    expect(inRange(d('2026-11-20'), range)).toBe(true);
    expect(inRange(d('2026-11-21'), range)).toBe(false);
    expect(inRange(d('2026-11-18'), null)).toBe(false);
  });
});
