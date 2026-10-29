'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { rangeKeys, toRange } from '../../core/date-range';
import type { DateInput } from '../../core/dates';
import { createRangeCalendar, type RangeCalendarInstance, type RangeCalendarOptions } from './engine';

type RangeValue = { start: DateInput; end: DateInput } | null;

export interface RangeCalendarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<RangeCalendarOptions, 'value'> {
  /** Controlled range; without it the calendar keeps its own (defaultValue). */
  value?: RangeValue;
  defaultValue?: RangeValue;
}

const keyOf = (value: RangeValue | undefined) => {
  const range = toRange(value);
  return range ? JSON.stringify(rangeKeys(range)) : 'null';
};

/** <RangeCalendar value={range} onChange={setRange} visibleMonths={2} />. */
export function RangeCalendar({ value, defaultValue, month, visibleMonths, firstDay, min, max, unavailable, locale, today, labels, onChange, className, ...props }: RangeCalendarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<RangeCalendarInstance | null>(null);
  const change = useLatest(onChange);
  const test = useLatest(unavailable);
  const start = useRef<RangeValue>(value !== undefined ? value : (defaultValue ?? null));
  const rules = typeof unavailable === 'function' ? 'function' : JSON.stringify(unavailable ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createRangeCalendar(ref.current, {
      value: value !== undefined ? value : start.current,
      month,
      visibleMonths,
      firstDay,
      min,
      max,
      // A function is read through a ref so a new closure each render does not rebuild the calendar.
      unavailable: typeof unavailable === 'function' ? (day) => (typeof test.current === 'function' ? test.current(day) : false) : unavailable,
      locale,
      today,
      labels,
      onChange: (range) => change.current?.(range),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [String(month ?? ''), visibleMonths, firstDay, String(min ?? ''), String(max ?? ''), rules, locale, String(today ?? '')]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && keyOf(value) !== keyOf(instance.current.value)) instance.current.setValue(value);
  }, [keyOf(value)]);
  return <div {...props} ref={ref} className={['mk-range-calendar', className].filter(Boolean).join(' ')} />;
}
