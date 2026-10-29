'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createTimeField, type TimeFieldInstance, type TimeFieldOptions } from './engine';

export interface TimeFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<TimeFieldOptions, 'value'> {
  /** Controlled time ('HH:MM', 24 h); without it the field keeps its own (defaultValue). */
  value?: string | null;
  defaultValue?: string | null;
}

/** <TimeField value={time} onChange={setTime} minuteStep={15} />. */
export function TimeField({ value, defaultValue, locale, hourCycle, seconds, minuteStep, min, max, label, name, disabled, readOnly, onChange, className, ...props }: TimeFieldProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<TimeFieldInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value !== undefined ? value : (defaultValue ?? null));
  useIsomorphicLayoutEffect(() => {
    const created = createTimeField(ref.current, {
      value: value !== undefined ? value : start.current,
      locale,
      hourCycle,
      seconds,
      minuteStep,
      min,
      max,
      label,
      name,
      disabled,
      readOnly,
      onChange: (next) => change.current?.(next),
    });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, hourCycle, seconds, minuteStep, min, max, label, name, disabled, readOnly]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.setValue(value);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-time-field', className].filter(Boolean).join(' ')} />;
}
