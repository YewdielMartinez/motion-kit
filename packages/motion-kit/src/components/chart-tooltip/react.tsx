'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createChartTooltip, type ChartTooltipInstance, type ChartTooltipOptions } from './engine';

export interface ChartTooltipProps extends HTMLAttributes<HTMLDivElement>, ChartTooltipOptions {}

/**
 * <ChartTooltip share><Chart tooltip={false} … /></ChartTooltip>, or over any chart with labels, series,
 * inset, min and max.
 */
export function ChartTooltip({ labels, series, align, inset, min, max, formatValue, delta, share, total, sort, pin, label, onIndexChange, className, children, ...props }: ChartTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ChartTooltipInstance | null>(null);
  const format = useLatest(formatValue);
  const change = useLatest(onIndexChange);
  const data = { labels, series, align, inset, min, max, delta, share, total, sort, pin, label };
  const key = JSON.stringify(data);
  const options = (): ChartTooltipOptions => ({
    ...data,
    formatValue: formatValue ? (value) => format.current?.(value) ?? String(value) : undefined,
    onIndexChange: (index) => change.current?.(index),
  });
  useIsomorphicLayoutEffect(() => {
    const created = createChartTooltip(ref.current, options());
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    instance.current?.update(options());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, Boolean(formatValue)]);
  return (
    <div {...props} ref={ref} className={['mk-chart-tooltip', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
