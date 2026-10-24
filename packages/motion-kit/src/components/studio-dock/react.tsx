'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createStudioDock, type StudioDockInstance, type StudioDockOptions } from './engine';

export interface StudioDockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, StudioDockOptions {
  /** Default stays inside its positioned demo/app panel. */
  fixed?: boolean;
  instanceRef?: { current: StudioDockInstance | null };
}
/** Composable light-DOM shell; use the data-mk-studio-* slots shown in the README. */
export function StudioDock({ duration, ease, focusOnOpen, trapFocus, onChange, fixed = false, instanceRef, className, children, ...props }: StudioDockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const change = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const instance = createStudioDock(ref.current, { duration, ease, focusOnOpen, trapFocus, onChange: state => change.current?.(state) });
    if (instanceRef) instanceRef.current = instance;
    return () => { instance.destroy(); if (instanceRef) instanceRef.current = null; };
  }, [duration, ease, focusOnOpen, trapFocus]);
  return <div {...props} ref={ref} className={['mk-studio-dock', fixed && 'mk-studio-dock--fixed', className].filter(Boolean).join(' ')}>{children}</div>;
}

export { useStudioDock } from '../../react/use-studio-dock';
