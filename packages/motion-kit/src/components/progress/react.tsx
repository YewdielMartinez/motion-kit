'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createProgress, type ProgressInstance, type ProgressOptions } from './engine';

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, ProgressOptions {}

/** <Progress value={42} label="Subida" showValue />; value={null} is indeterminate. The engine owns the drawing and ARIA. */
export function Progress({ value, min, max, label, variant, showValue, formatValue, className, ...props }: ProgressProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ProgressInstance | null>(null);
  const current = useLatest(value);
  const format = useLatest(formatValue);
  const formatted = formatValue !== undefined;
  useIsomorphicLayoutEffect(() => {
    const created = createProgress(ref.current, {
      value: current.current,
      min,
      max,
      label,
      variant,
      showValue,
      formatValue: formatted ? (n, ratio) => format.current?.(n, ratio) ?? '' : undefined,
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
  }, [min, max, label, variant, showValue, formatted]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setValue(value === undefined ? (min ?? 0) : value);
  }, [value]);
  return <div {...props} ref={ref} className={['mk-progress', className].filter(Boolean).join(' ')} />;
}
