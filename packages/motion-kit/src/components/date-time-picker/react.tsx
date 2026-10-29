'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import type { DateInput } from '../../core/dates';
import { createDateTimePicker, dateTimeKey, toDateTimeValue, type DateTimePickerInstance, type DateTimePickerOptions } from './engine';

export interface DateTimePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<DateTimePickerOptions, 'value'> {
  /** Controlled value (Date or 'YYYY-MM-DDTHH:MM'); without it the picker keeps its own (defaultValue). */
  value?: DateInput | null;
  defaultValue?: DateInput | null;
}

const keyOf = (value: DateInput | null | undefined) => {
  const date = toDateTimeValue(value);
  return date ? dateTimeKey(date) : 'null';
};

/** <DateTimePicker value={when} onChange={setWhen} minuteStep={15} />. */
export function DateTimePicker({ value, defaultValue, min, max, locale, hourCycle, minuteStep, firstDay, unavailable, today, label, name, disabled, onChange, className, ...props }: DateTimePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<DateTimePickerInstance | null>(null);
  const change = useLatest(onChange);
  const test = useLatest(unavailable);
  const start = useRef<DateInput | null>(value !== undefined ? value : (defaultValue ?? null));
  const rules = typeof unavailable === 'function' ? 'function' : JSON.stringify(unavailable ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createDateTimePicker(ref.current, {
      value: value !== undefined ? value : start.current,
      min,
      max,
      locale,
      hourCycle,
      minuteStep,
      firstDay,
      unavailable: typeof unavailable === 'function' ? (day) => (typeof test.current === 'function' ? test.current(day) : false) : unavailable,
      today,
      label,
      name,
      disabled,
      onChange: (next) => change.current?.(next),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [String(min ?? ''), String(max ?? ''), locale, hourCycle, minuteStep, firstDay, rules, String(today ?? ''), label, name, disabled]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && keyOf(value) !== keyOf(instance.current.value)) instance.current.setValue(value);
  }, [keyOf(value)]);
  return <div {...props} ref={ref} className={['mk-date-time-picker', className].filter(Boolean).join(' ')} />;
}
