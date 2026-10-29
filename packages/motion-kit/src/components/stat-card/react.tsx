'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createStatCard, type StatCardInstance, type StatCardOptions } from './engine';

export interface StatCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, StatCardOptions {}

/** <StatCard label="Ingresos" value={128400} previous={118900} format={{ style: 'currency', currency: 'MXN' }} series={week} />. */
export function StatCard({ label, value, previous, format, locale, positive, comparison, series, target, countOnView, className, ...props }: StatCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<StatCardInstance | null>(null);
  const formatter = useLatest(format);
  const custom = typeof format === 'function';
  const data = { label, value, previous, positive, comparison, series, target, format: custom ? undefined : format };
  const key = JSON.stringify(data);
  const options = () => ({ ...data, format: custom ? (n: number) => (formatter.current as (n: number) => string)(n) : data.format });
  useIsomorphicLayoutEffect(() => {
    const created = createStatCard(ref.current, { ...options(), locale, countOnView });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, countOnView]);
  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    instance.current?.update(options());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, custom]);
  return <div {...props} ref={ref} className={['mk-stat-card', className].filter(Boolean).join(' ')} />;
}
