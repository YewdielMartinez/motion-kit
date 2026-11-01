'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createBentoGrid, type BentoGridOptions, type BentoGridInstance } from './engine';

export interface BentoGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, BentoGridOptions {
  instanceRef?: MutableRefObject<BentoGridInstance | null>;

}
export function BentoGrid({ columns, gap, filter, duration, onChange, instanceRef, className, children, ...props }: BentoGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<BentoGridInstance | null>(null);
  const onChangeRef = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const created = createBentoGrid(root.current, { columns, gap, filter, duration, onChange: (...args) => onChangeRef.current?.(...args) });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
    // Options update the existing engine so timers, selection and scroll state survive.
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setOptions({ columns, gap, filter, duration });
  }, [columns, gap, filter, duration]);
  useIsomorphicLayoutEffect(() => { if (instanceRef) instanceRef.current = instance.current; return () => { if (instanceRef) instanceRef.current = null; }; }, [instanceRef]);
  return <div {...props} ref={root} className={['mk-bento-grid', className].filter(Boolean).join(' ')}>{children}</div>;
}
