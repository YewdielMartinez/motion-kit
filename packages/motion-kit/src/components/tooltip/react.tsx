'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createTooltip, type TooltipInstance, type TooltipOptions } from './engine';

export interface TooltipProps extends HTMLAttributes<HTMLSpanElement>, TooltipOptions {}

/** <Tooltip content="Copiar enlace"><button>…</button></Tooltip>: the first focusable child is the trigger. */
export function Tooltip({ content, placement, openDelay, closeDelay, interactive, arrow, onOpenChange, className, children, ...props }: TooltipProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const instance = useRef<TooltipInstance | null>(null);
  const change = useLatest(onOpenChange);
  useIsomorphicLayoutEffect(() => {
    const created = createTooltip(ref.current, { content, placement, openDelay, closeDelay, interactive, arrow, onOpenChange: (open) => change.current?.(open) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placement, openDelay, closeDelay, interactive, arrow]);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setContent(content ?? '');
  }, [content]);
  return (
    <span {...props} ref={ref} className={['mk-tooltip', className].filter(Boolean).join(' ')}>
      {children}
    </span>
  );
}
