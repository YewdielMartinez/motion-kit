'use client';
import { useRef, type HTMLAttributes, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createMorphingPageDots, type MorphingPageDotsInstance, type MorphingPageDotsOptions } from './engine';

export interface MorphingPageDotsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dangerouslySetInnerHTML' | 'onChange'>, MorphingPageDotsOptions {
  defaultValue?: number;
  instanceRef?: Ref<MorphingPageDotsInstance>;
}
export function MorphingPageDots({ count, value, defaultValue = 0, label, labels, pageIds, disabled, onChange, instanceRef, className, ...props }: MorphingPageDotsProps) {
  const { children: _children, dangerouslySetInnerHTML: _html, ...safe } = props as HTMLAttributes<HTMLDivElement>;
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<MorphingPageDotsInstance | null>(null);
  const current = useLatest({ value, onChange });
  const retained = useRef(defaultValue);
  const labelsKey = JSON.stringify(labels); const pagesKey = JSON.stringify(pageIds);
  useIsomorphicLayoutEffect(() => {
    let created: MorphingPageDotsInstance;
    created = createMorphingPageDots(root.current, {
      count, value: current.current.value ?? retained.current, label, labels, pageIds, disabled,
      onChange: (next) => { current.current.onChange?.(next); if (current.current.value !== undefined) created.setValue(current.current.value); },
    });
    instance.current = created;
    return () => { retained.current = created.value; created.destroy(); instance.current = null; };
  }, [count, label, labelsKey, pagesKey, disabled]);
  useIsomorphicLayoutEffect(() => { if (value !== undefined) instance.current?.setValue(value); }, [value]);
  useIsomorphicLayoutEffect(() => {
    if (typeof instanceRef === 'function') instanceRef(instance.current); else if (instanceRef) instanceRef.current = instance.current;
    return () => { if (typeof instanceRef === 'function') instanceRef(null); else if (instanceRef) instanceRef.current = null; };
  }, [instanceRef, count, label, labelsKey, pagesKey, disabled]);
  return <div {...safe} ref={root} className={['mk-morphing-page-dots', className].filter(Boolean).join(' ')} />;
}
