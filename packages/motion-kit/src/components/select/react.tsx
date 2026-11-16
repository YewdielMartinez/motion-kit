'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSelect, type SelectInstance, type SelectOptions } from './engine';

export interface SelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<SelectOptions, 'value'> {
  /** Controlled value; without it the select keeps its own (defaultValue). */
  value?: string;
  defaultValue?: string;
}

/** <Select label="Equipo" options={teams} value={team} onChange={setTeam} size="sm" />. */
export function Select({ options, value, defaultValue, name, label, placeholder, disabled, size, variant, labels, onChange, className, ...props }: SelectProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SelectInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  const optionsKey = JSON.stringify(options ?? null);
  const labelsKey = JSON.stringify(labels ?? null);
  const latest = useRef({ options, size, variant, labels });
  latest.current = { options, size, variant, labels };
  useIsomorphicLayoutEffect(() => {
    const now = latest.current;
    const created = createSelect(ref.current, { options: now.options, value: value ?? start.current, name, label, placeholder, disabled, size: now.size, variant: now.variant, labels: now.labels, onChange: (next) => change.current?.(next) });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // The options, size, variant and labels update in place below; only these rebuild the button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, label, placeholder, disabled]);
  // Same content, new array: nothing happens. Different content: the menu is refilled and the chosen value stays.
  const built = useRef(optionsKey);
  useIsomorphicLayoutEffect(() => {
    if (built.current === optionsKey) return;
    built.current = optionsKey;
    if (latest.current.options) instance.current?.setOptions(latest.current.options);
  }, [optionsKey]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setSize(size ?? 'md');
  }, [size]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setVariant(variant ?? 'filled');
  }, [variant]);
  const builtLabels = useRef(labelsKey);
  useIsomorphicLayoutEffect(() => {
    if (builtLabels.current === labelsKey) return;
    builtLabels.current = labelsKey;
    instance.current?.setLabels(latest.current.labels ?? {});
  }, [labelsKey]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.setValue(value, false);
  }, [value, optionsKey]);
  return <div {...props} ref={ref} className={['mk-select', className].filter(Boolean).join(' ')} />;
}
