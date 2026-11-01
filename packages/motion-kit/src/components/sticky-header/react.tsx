'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createStickyHeader, type StickyHeaderOptions, type StickyHeaderInstance } from './engine';

export interface StickyHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, StickyHeaderOptions {
  instanceRef?: MutableRefObject<StickyHeaderInstance | null>;

}
export function StickyHeader({ scroller, expandedHeight, compactHeight, threshold, range, top, disabled, onChange, instanceRef, className, children, ...props }: StickyHeaderProps) {
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<StickyHeaderInstance | null>(null);
  const onChangeRef = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const created = createStickyHeader(root.current, { scroller, expandedHeight, compactHeight, threshold, range, top, disabled, onChange: (...args) => onChangeRef.current?.(...args) });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
    // Options update the existing engine so timers, selection and scroll state survive.
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setOptions({ scroller, expandedHeight, compactHeight, threshold, range, top, disabled });
  }, [scroller, expandedHeight, compactHeight, threshold, range, top, disabled]);
  useIsomorphicLayoutEffect(() => { if (instanceRef) instanceRef.current = instance.current; return () => { if (instanceRef) instanceRef.current = null; }; }, [instanceRef]);
  return <div {...props} ref={root} className={['mk-sticky-header', className].filter(Boolean).join(' ')}><div data-mk-sticky-surface="" className="mk-sticky-header__surface">{children}</div></div>;
}
