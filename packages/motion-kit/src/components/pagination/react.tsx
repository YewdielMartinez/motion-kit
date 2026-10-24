'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createPagination, type PaginationOptions } from './engine';
export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>, PaginationOptions {
  previousLabel?: string; nextLabel?: string;
}
export function Pagination({ totalPages, page, siblings, pageLabel, onChange, previousLabel = 'Página anterior', nextLabel = 'Página siguiente', className, ...props }: PaginationProps) {
  const ref = useRef<HTMLElement>(null);
  const selected = useRef<number | undefined>(undefined);
  const change = useLatest(onChange);
  const label = useLatest(pageLabel);
  useIsomorphicLayoutEffect(() => {
    const instance = createPagination(ref.current, { totalPages, page: page ?? selected.current, siblings, pageLabel: (n) => label.current?.(n) ?? `Página ${n}`, onChange: (n) => change.current?.(n) });
    return () => { selected.current = instance.page; instance.destroy(); };
  }, [totalPages, page, siblings, pageLabel]);
  return <nav aria-label="Paginación" {...props} ref={ref} className={['mk-pagination', className].filter(Boolean).join(' ')}>
    <button type="button" data-mk-pagination-previous aria-label={previousLabel}>←</button>
    <span data-mk-pagination-pages />
    <button type="button" data-mk-pagination-next aria-label={nextLabel}>→</button>
  </nav>;
}
