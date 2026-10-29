import { describe, expect, test } from 'vitest';
import {
  dayPeriods, daysIn, defaultHour12, formatSegment, formatTime, parseTime, segmentLayout, segmentLimits, stepSegment, timeMinutes, to12, to24, typeDigit,
} from '../src/core/segments';

const order = (parts: ReturnType<typeof segmentLayout>) => parts.map((part) => ('literal' in part ? part.literal : part.type));

describe('segments', () => {
  test('layout per locale: Spanish dd/mm/aaaa and 24 h, en-US mm/dd/yyyy and 12 h', () => {
    expect(order(segmentLayout('date', 'es'))).toEqual(['day', '/', 'month', '/', 'year']);
    expect(order(segmentLayout('date', 'en-US'))).toEqual(['month', '/', 'day', '/', 'year']);
    expect(order(segmentLayout('time', 'es'))).toEqual(['hour', ':', 'minute']);
    expect(order(segmentLayout('time', 'es', { seconds: true }))).toEqual(['hour', ':', 'minute', ':', 'second']);
    expect(order(segmentLayout('time', 'en-US'))).toEqual(['hour', ':', 'minute', ' ', 'dayPeriod']);
    expect(order(segmentLayout('time', 'en-US', { hour12: false }))).toEqual(['hour', ':', 'minute']);
    expect([defaultHour12('es'), defaultHour12('en-US')]).toEqual([false, true]);
    expect(dayPeriods('en-US')).toEqual(['AM', 'PM']);
    expect(dayPeriods('es')).toEqual(['a. m.', 'p. m.']);
  });

  test('limits and stepping with wrap; steps land on multiples', () => {
    expect([segmentLimits('hour'), segmentLimits('hour', true), segmentLimits('year')]).toEqual([[0, 23], [1, 12], [1, 9999]]);
    expect(stepSegment(23, 1, [0, 23])).toBe(0);
    expect(stepSegment(0, -1, [0, 23])).toBe(23);
    expect(stepSegment(30, 15, [0, 59], 15)).toBe(45);
    expect(stepSegment(32, 15, [0, 59], 15)).toBe(45);
    expect(stepSegment(32, -15, [0, 59], 15)).toBe(30);
    expect(stepSegment(45, 15, [0, 59], 15)).toBe(0);
    expect(stepSegment(null, 1, [1, 12])).toBe(1);
    expect(stepSegment(null, -15, [0, 59], 15)).toBe(45);
  });

  test('typing fills a segment and says when it is full', () => {
    expect(typeDigit('', '2', [1, 31])).toEqual({ buffer: '2', value: 2, done: false });
    expect(typeDigit('2', '3', [1, 31])).toEqual({ buffer: '', value: 23, done: true });
    expect(typeDigit('', '4', [1, 31])).toEqual({ buffer: '', value: 4, done: true });
    expect(typeDigit('3', '4', [1, 31])).toEqual({ buffer: '', value: 4, done: true });
    expect(typeDigit('', '0', [1, 12])).toEqual({ buffer: '0', value: null, done: false });
    expect(typeDigit('0', '7', [1, 12])).toEqual({ buffer: '', value: 7, done: true });
    expect(typeDigit('202', '6', [1, 9999])).toEqual({ buffer: '', value: 2026, done: true });
    expect(typeDigit('', '7', [0, 59])).toEqual({ buffer: '', value: 7, done: true });
  });

  test('time values: parse, format, compare, 12 h', () => {
    expect(parseTime('9:30')).toEqual({ hour: 9, minute: 30, second: 0 });
    expect(parseTime('13:05:09')).toEqual({ hour: 13, minute: 5, second: 9 });
    for (const bad of ['', '24:00', '9:60', '9', 'nueve']) expect(parseTime(bad), bad).toBeNull();
    expect(formatTime({ hour: 9, minute: 5, second: 3 })).toBe('09:05');
    expect(formatTime({ hour: 9, minute: 5, second: 3 }, true)).toBe('09:05:03');
    expect(timeMinutes({ hour: 1, minute: 30, second: 30 })).toBe(90.5);
    expect([to12(0), to12(12), to12(13)]).toEqual([{ hour: 12, period: 0 }, { hour: 12, period: 1 }, { hour: 1, period: 1 }]);
    expect([to24(12, 0), to24(12, 1), to24(1, 1)]).toEqual([0, 12, 13]);
  });

  test('segment text and month lengths', () => {
    expect([formatSegment('day', 3), formatSegment('year', 26), formatSegment('dayPeriod', 1, ['a. m.', 'p. m.'])]).toEqual(['03', '0026', 'p. m.']);
    expect([daysIn(2026, 2), daysIn(2028, 2), daysIn(2026, 11)]).toEqual([28, 29, 30]);
  });
});
