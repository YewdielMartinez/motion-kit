'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSelect, type SelectInstance, type SelectOptions } from './engine';

export interface SelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<SelectOptions, 'value'> {
  /** Controlled value; without it the select keeps its own (defaultValue). */
  value?: string;
  defaultValue?: string;
}

/** <Select label="Equipo" options={teams} value={team} onChange={setTeam} />. */
export function Select({ options, value, defaultValue, name, label, placeholder, disabled, onChange, className, ...props }: SelectProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SelectInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  const key = JSON.stringify(options ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createSelect(ref.current, { options, value: value ?? start.current, name, label, placeholder, disabled, onChange: (next) => change.current?.(next) });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, name, label, placeholder, disabled]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.setValue(value, false);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-select', className].filter(Boolean).join(' ')} />;
}
