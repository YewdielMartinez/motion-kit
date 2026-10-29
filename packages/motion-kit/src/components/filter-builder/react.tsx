'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import type { FilterGroup } from '../../core/filter';
import { createFilterBuilder, type FilterBuilderInstance, type FilterBuilderOptions } from './engine';

export interface FilterBuilderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, FilterBuilderOptions {
  /** Controlled filter; without it the builder keeps its own (defaultValue). */
  value?: FilterGroup;
  defaultValue?: FilterGroup;
}

/** <FilterBuilder fields={fields} value={filter} onChange={setFilter} />. */
export function FilterBuilder({ fields, value, defaultValue, maxDepth, label, summary, onChange, className, ...props }: FilterBuilderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<FilterBuilderInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue);
  const fieldsKey = JSON.stringify(fields);
  useIsomorphicLayoutEffect(() => {
    const created = createFilterBuilder(ref.current, { fields, value: value ?? start.current, maxDepth, label, summary, onChange: (next) => change.current?.(next) });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldsKey, maxDepth, label, summary]);
  const valueKey = JSON.stringify(value ?? null);
  useIsomorphicLayoutEffect(() => {
    if (value && instance.current && JSON.stringify(instance.current.value) !== valueKey) instance.current.setValue(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKey]);
  return <div {...props} ref={ref} className={['mk-filter-builder', className].filter(Boolean).join(' ')} />;
}
