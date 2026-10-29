'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createStarRating, type StarRatingInstance, type StarRatingOptions } from './engine';

export interface StarRatingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, Omit<StarRatingOptions, 'value'> {
  /** Controlled value; without it the stars keep their own (defaultValue). */
  value?: number;
  defaultValue?: number;
}

/** <StarRating value={stars} onChange={setStars} allowClear /> or <StarRating readonly value={4.5} />. */
export function StarRating({ value, defaultValue, max, name, label, labels, readonly, allowClear, disabled, onChange, className, ...props }: StarRatingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<StarRatingInstance | null>(null);
  const change = useLatest(onChange);
  const start = useRef(value ?? defaultValue ?? 0);
  const key = JSON.stringify(labels ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createStarRating(ref.current, { value: value ?? start.current, max, name, label, labels, readonly, allowClear, disabled, onChange: (next) => change.current?.(next) });
    instance.current = created;
    return () => {
      start.current = created.value;
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max, name, label, key, readonly, allowClear, disabled]);
  useIsomorphicLayoutEffect(() => {
    if (value !== undefined && instance.current && instance.current.value !== value) instance.current.setValue(value);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-star-rating', className].filter(Boolean).join(' ')} />;
}
