'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createBreadcrumb, type BreadcrumbInstance, type BreadcrumbItem, type BreadcrumbOptions } from './engine';

export interface BreadcrumbProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>, Omit<BreadcrumbOptions, 'items'> {
  items: BreadcrumbItem[];
}

/** <Breadcrumb items={path} onNavigate={(item, i, event) => { event.preventDefault(); go(item.href) }} />. */
export function Breadcrumb({ items, label, maxItems, onNavigate, className, ...props }: BreadcrumbProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<BreadcrumbInstance | null>(null);
  const navigate = useLatest(onNavigate);
  const key = JSON.stringify(items);
  useIsomorphicLayoutEffect(() => {
    const created = createBreadcrumb(ref.current, { items, label, maxItems, onNavigate: (item, index, event) => navigate.current?.(item, index, event) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, maxItems]);
  useIsomorphicLayoutEffect(() => {
    if (instance.current && JSON.stringify(instance.current.items) !== key) instance.current.setItems(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <div {...props} ref={ref} className={['mk-breadcrumb', className].filter(Boolean).join(' ')} />;
}
