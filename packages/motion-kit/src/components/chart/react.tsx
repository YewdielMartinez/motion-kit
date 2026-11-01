'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createChart, type ChartInstance, type ChartOptions } from './engine';

export interface ChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'>, ChartOptions {
  instanceRef?: { current: ChartInstance | null };
}

/**
 * <Chart type="bar" stacked labels={weeks} series={[{ name: 'Ana', values }]} formatValue={money} label="Sesiones por semana" />.
 * Data changes redraw in place; the selection survives when its point still exists.
 */
export function Chart({ type, labels, series, points, stacked, barStyle, barTrack, barFill, barWidth, curve, formatValue, label, height, emptyLabel, legend, tooltip, axis, endLabel, onSelect, instanceRef, className, ...props }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ChartInstance | null>(null);
  const format = useLatest(formatValue);
  const select = useLatest(onSelect);
  const formatted = formatValue !== undefined;
  const data = { type, labels, series, points, stacked, barStyle, barTrack, barFill, barWidth, curve, label, height, emptyLabel, legend, tooltip, axis, endLabel };
  const key = JSON.stringify(data);
  const latest = useLatest(data);
  const options = (): ChartOptions => ({
    ...latest.current,
    formatValue: formatted ? (value) => format.current?.(value) ?? String(value) : undefined,
    onSelect: (index) => select.current?.(index),
  });
  useIsomorphicLayoutEffect(() => {
    const created = createChart(ref.current, options());
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // Created once; data is pushed below.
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
  }, [key, formatted]);
  return <div {...props} ref={ref} className={['mk-chart', className].filter(Boolean).join(' ')} />;
}
