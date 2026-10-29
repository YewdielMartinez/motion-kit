'use client';
import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createHoldConfirm, type HoldConfirmOptions } from './engine';

export interface HoldConfirmProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'>, HoldConfirmOptions {
  children?: ReactNode;
}

/**
 * <HoldConfirm onConfirm={removeAccount}>Eliminar cuenta</HoldConfirm>: hold the button to confirm.
 * The engine moves the label into its own span, so pass plain text or inline content.
 */
export function HoldConfirm({ duration, resetAfter, holdingLabel, doneLabel, hint, disabled, onConfirm, className, children, ...props }: HoldConfirmProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const confirm = useLatest(onConfirm);
  useIsomorphicLayoutEffect(() => {
    const instance = createHoldConfirm(ref.current, { duration, resetAfter, holdingLabel, doneLabel, hint, disabled, onConfirm: () => confirm.current?.() });
    return () => instance.destroy();
  }, [duration, resetAfter, holdingLabel, doneLabel, hint, disabled]);
  return (
    <span ref={ref} className={['mk-hold-confirm', className].filter(Boolean).join(' ')}>
      <button type="button" {...props}>
        <span data-mk-hold-text="">{children}</span>
      </button>
    </span>
  );
}
