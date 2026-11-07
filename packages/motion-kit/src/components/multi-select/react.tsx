'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createMultiSelect, type MultiSelectInstance, type MultiSelectOptions } from './engine';

export interface MultiSelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, MultiSelectOptions {
  /** Controlled values; without it the field keeps its own (defaultValue). */
  value?: string[];
  defaultValue?: string[];
}

/** <MultiSelect options={people} value={chosen} onChange={setChosen} max={3} />. */
export function MultiSelect({ options, value, defaultValue, placeholder, label, name, max, closeOnSelect, disabled, labels, onChange, className, ...props }: MultiSelectProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<MultiSelectInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue ?? []);
  const optionsKey = JSON.stringify(options ?? null);
  const labelsKey = JSON.stringify(labels ?? {});
  useIsomorphicLayoutEffect(() => {
    const created = createMultiSelect(ref.current, { options, value: value ?? start.current, placeholder, label, name, max, closeOnSelect, disabled, labels, onChange: (next) => change.current?.(next) });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder, label, name, max, closeOnSelect, disabled, labelsKey]);
  useIsomorphicLayoutEffect(() => {
    if (options && instance.current) instance.current.setOptions(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionsKey]);
  const valueKey = JSON.stringify(value ?? null);
  useIsomorphicLayoutEffect(() => {
    if (value && instance.current && JSON.stringify(instance.current.value) !== valueKey) instance.current.setValue(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKey]);
  return <div {...props} ref={ref} className={['mk-multi-select', className].filter(Boolean).join(' ')} />;
}
