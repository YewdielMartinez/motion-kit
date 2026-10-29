'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createEmptyState, type EmptyStateInstance, type EmptyStateOptions } from './engine';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'>, EmptyStateOptions {}

/** <EmptyState illustration="search" title="Sin resultados" actions={[{ id: 'clear', label: 'Borrar filtros' }]} onAction={…} />. */
export function EmptyState({ illustration, title, description, actions, loop, onAction, className, ...props }: EmptyStateProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<EmptyStateInstance | null>(null);
  const action = useLatest(onAction);
  const content = { illustration, title, description, actions };
  const key = JSON.stringify(content);
  useIsomorphicLayoutEffect(() => {
    const created = createEmptyState(ref.current, { ...content, loop, onAction: (id, event) => action.current?.(id, event) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop]);
  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    instance.current?.update(content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <div {...props} ref={ref} className={['mk-empty-state', className].filter(Boolean).join(' ')} />;
}
