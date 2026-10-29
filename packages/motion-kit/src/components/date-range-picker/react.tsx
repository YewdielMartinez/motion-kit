'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { rangeKeys, toRange } from '../../core/date-range';
import type { DateInput } from '../../core/dates';
import { createDateRangePicker, type DateRangePickerInstance, type DateRangePickerOptions } from './engine';

type RangeValue = { start: DateInput; end: DateInput } | null;

export interface DateRangePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<DateRangePickerOptions, 'value'> {
  /** Controlled range; without it the picker keeps its own (defaultValue). */
  value?: RangeValue;
  defaultValue?: RangeValue;
}

const keyOf = (value: RangeValue | undefined) => {
  const range = toRange(value);
  return range ? JSON.stringify(rangeKeys(range)) : 'null';
};

/** <DateRangePicker value={range} onChange={setRange} presets={[…]} />. */
export function DateRangePicker({ value, defaultValue, min, max, unavailable, firstDay, locale, today, label, name, presets, disabled, onChange, className, ...props }: DateRangePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<DateRangePickerInstance | null>(null);
  const change = useLatest(onChange);
  const test = useLatest(unavailable);
  const start = useRef<RangeValue>(value !== undefined ? value : (defaultValue ?? null));
  const rules = typeof unavailable === 'function' ? 'function' : JSON.stringify(unavailable ?? null);
  const presetKey = JSON.stringify(presets ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createDateRangePicker(ref.current, {
      value: value !== undefined ? value : start.current,
      min,
      max,
      unavailable: typeof unavailable === 'function' ? (day) => (typeof test.current === 'function' ? test.current(day) : false) : unavailable,
      firstDay,
      locale,
      today,
      label,
      name,
      presets,
      disabled,
      onChange: (range) => change.current?.(range),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [String(min ?? ''), String(max ?? ''), rules, firstDay, locale, String(today ?? ''), label, name, presetKey, disabled]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && keyOf(value) !== keyOf(instance.current.value)) instance.current.setValue(value);
  }, [keyOf(value)]);
  return <div {...props} ref={ref} className={['mk-date-range-picker', className].filter(Boolean).join(' ')} />;
}
