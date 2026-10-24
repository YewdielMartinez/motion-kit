'use client';
import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createHoverCard, type HoverCardOptions } from './engine';
export interface HoverCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, HoverCardOptions {
  trigger: ReactNode; children: ReactNode; triggerLabel?: string; panelLabel?: string;
}
export function HoverCard({ trigger, children, triggerLabel, panelLabel = 'Vista previa', openDelay, closeDelay, placement, onOpenChange, className, ...props }: HoverCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const change = useLatest(onOpenChange);
  useIsomorphicLayoutEffect(() => {
    const instance = createHoverCard(ref.current, { openDelay, closeDelay, placement, onOpenChange: (n) => change.current?.(n) });
    return () => instance.destroy();
  }, [openDelay, closeDelay, placement]);
  return <div {...props} ref={ref} className={['mk-hover-card', className].filter(Boolean).join(' ')}>
    <button type="button" className="mk-button mk-button--tonal" data-mk-hover-trigger aria-label={triggerLabel} aria-expanded="false">{trigger}</button>
    <div data-mk-hover-panel role="region" aria-label={panelLabel} hidden>{children}</div>
  </div>;
}
