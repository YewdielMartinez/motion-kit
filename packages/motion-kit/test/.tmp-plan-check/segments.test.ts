import { describe, expect, test } from 'vitest';
import {
  daysIn, dayPeriodNames, fieldLayout, formatTime, parseTime, segmentLimits, segmentText, stepSegment, timeMinutes, to12, to24, typeDigit, uses12Hours,
} from './segments';

const types = (parts: ReturnType<typeof fieldLayout>) => parts.filter((p) => p.type !== 'literal').map((p) => p.type);

describe('segment layout', () => {
  test('dates follow the locale order and separator', () => {
    expect(types(fieldLayout('es', 'date'))).toEqual(['day', 'month', 'year']);
    expect(types(fieldLayout('en-US', 'date'))).toEqual(['month', 'day', 'year']);
    expect(fieldLayout('es', 'date').find((p) => p.type === 'literal')?.text).toBe('/');
  });

  test('times: 24 h in es, 12 h with a day period in en-US', () => {
    expect(uses12Hours('es')).toBe(false);
    expect(uses12Hours('en-US')).toBe(true);
    expect(fieldLayout('es', 'time').map((p) => p.type)).toEqual(['hour', 'literal', 'minute']);
    expect(types(fieldLayout('en-US', 'time', { seconds: true }))).toEqual(['hour', 'minute', 'second', 'dayPeriod']);
    expect(types(fieldLayout('es', 'time', { hour12: true }))).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(dayPeriodNames('en-US')).toEqual(['AM', 'PM']);
  });
});

describe('segment editing', () => {
  test('limits know month lengths and the hour cycle', () => {
    expect(daysIn(2024, 2)).toBe(29);
    expect(segmentLimits('day', { year: 2026, month: 2 })).toEqual({ min: 1, max: 28 });
    expect(segmentLimits('day')).toEqual({ min: 1, max: 31 });
    expect(segmentLimits('hour', { hour12: true })).toEqual({ min: 1, max: 12 });
    expect(segmentLimits('hour')).toEqual({ min: 0, max: 23 });
  });

  test('arrows wrap; an empty segment starts at its start', () => {
    const hours = segmentLimits('hour');
    expect(stepSegment(23, 1, hours)).toBe(0);
    expect(stepSegment(0, -1, segmentLimits('minute'))).toBe(59);
    expect(stepSegment(12, 1, segmentLimits('hour', { hour12: true }))).toBe(1);
    expect(stepSegment(null, 1, hours, 9)).toBe(9);
    expect(stepSegment(50, 15, segmentLimits('minute'))).toBe(5);
  });

  test('typing digits: fills, overflows into a new number, and says when to move on', () => {
    const hours = segmentLimits('hour');
    expect(typeDigit('', '1', hours)).toEqual({ buffer: '1', value: 1, done: false });
    expect(typeDigit('1', '3', hours)).toEqual({ buffer: '13', value: 13, done: true });
    expect(typeDigit('', '7', hours)).toEqual({ buffer: '7', value: 7, done: true });
    expect(typeDigit('2', '5', hours)).toEqual({ buffer: '5', value: 5, done: true });
    const months = segmentLimits('month');
    expect(typeDigit('', '0', months)).toEqual({ buffer: '0', value: null, done: false });
    expect(typeDigit('0', '5', months)).toEqual({ buffer: '05', value: 5, done: true });
    expect(typeDigit('0', '0', months)).toEqual({ buffer: '00', value: 1, done: true });
    const years = segmentLimits('year');
    expect(typeDigit('202', '6', years)).toEqual({ buffer: '2026', value: 2026, done: true });
    expect(typeDigit('2', '0', years).done).toBe(false);
  });

  test('segment text', () => {
    expect(segmentText('hour', 5)).toBe('05');
    expect(segmentText('year', 26)).toBe('0026');
    expect(segmentText('day', null)).toBe('––');
    expect(segmentText('year', null)).toBe('––––');
    expect(segmentText('dayPeriod', 1, ['AM', 'PM'])).toBe('PM');
  });
});

describe('time values', () => {
  test('parse and format HH:MM[:SS]', () => {
    expect(parseTime('9:05')).toEqual({ hour: 9, minute: 5, second: 0 });
    expect(parseTime('13:45:30')).toEqual({ hour: 13, minute: 45, second: 30 });
    for (const junk of ['24:00', '09:5', '', null, '9.05']) expect(parseTime(junk), String(junk)).toBeNull();
    expect(formatTime({ hour: 9, minute: 5, second: 0 })).toBe('09:05');
    expect(formatTime({ hour: 9, minute: 5, second: 0 }, true)).toBe('09:05:00');
    expect(timeMinutes({ hour: 1, minute: 30, second: 0 })).toBe(90);
  });

  test('12 ↔ 24 h', () => {
    expect(to12(0)).toEqual({ hour: 12, period: 0 });
    expect(to12(13)).toEqual({ hour: 1, period: 1 });
    expect(to24(12, 0)).toBe(0);
    expect(to24(12, 1)).toBe(12);
    expect(to24(1, 1)).toBe(13);
  });
});
