'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createScrollPreviewDock, type ScrollPreviewDockOptions, type ScrollPreviewDockInstance } from './engine';

export interface ScrollPreviewDockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'dangerouslySetInnerHTML'>, ScrollPreviewDockOptions {
  instanceRef?: MutableRefObject<ScrollPreviewDockInstance | null>;
  children?: never;
  dangerouslySetInnerHTML?: never;
}
export function ScrollPreviewDock({ items, scroller, offset, label, disabled, onChange, instanceRef, className, children, dangerouslySetInnerHTML: _html, ...props }: ScrollPreviewDockProps) {
  const root = useRef<HTMLDivElement>(null);
  const instance = useRef<ScrollPreviewDockInstance | null>(null);
  const onChangeRef = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const created = createScrollPreviewDock(root.current, { items, scroller, offset, label, disabled, onChange: (...args) => onChangeRef.current?.(...args) });
    instance.current = created;
    return () => { created.destroy(); instance.current = null; };
    // Options update the existing engine so timers, selection and scroll state survive.
  }, []);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setOptions({ items, scroller, offset, label, disabled });
  }, [items, scroller, offset, label, disabled]);
  useIsomorphicLayoutEffect(() => { if (instanceRef) instanceRef.current = instance.current; return () => { if (instanceRef) instanceRef.current = null; }; }, [instanceRef]);
  return <div {...props} ref={root} className={['mk-scroll-preview-dock', className].filter(Boolean).join(' ')}></div>;
}
