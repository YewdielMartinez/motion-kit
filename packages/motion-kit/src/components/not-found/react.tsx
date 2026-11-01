'use client';
import { useRef, type HTMLAttributes, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createNotFound, type NotFoundInstance, type NotFoundOptions } from './engine';

export interface NotFoundProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dangerouslySetInnerHTML' | 'title'>, NotFoundOptions { instanceRef?: Ref<NotFoundInstance>; }
export function NotFound({ brand, title, description, homeHref, homeLabel, backLabel, showBack, onBack, instanceRef, className, ...props }: NotFoundProps) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...safe } = props as HTMLAttributes<HTMLDivElement>;
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<NotFoundInstance | null>(null);
  const current = useLatest(onBack);
  const hasBack = Boolean(onBack);
  useIsomorphicLayoutEffect(() => {
    const created = createNotFound(root.current, { brand, title, description, homeHref, homeLabel, backLabel, showBack, onBack: hasBack ? () => current.current?.() : undefined });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
  }, [brand, title, description, homeHref, homeLabel, backLabel, showBack, hasBack]);
  useIsomorphicLayoutEffect(() => {
    if (typeof instanceRef === 'function') instanceRef(instance.current); else if (instanceRef) instanceRef.current = instance.current;
    return () => { if (typeof instanceRef === 'function') instanceRef(null); else if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, brand, title, description, homeHref, homeLabel, backLabel, showBack, hasBack]);
  return <div {...safe} ref={root} className={['mk-not-found', className].filter(Boolean).join(' ')} />;
}
