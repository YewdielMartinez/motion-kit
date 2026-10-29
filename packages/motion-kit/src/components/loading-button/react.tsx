'use client';
import { useRef, type ButtonHTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createLoadingButton, type LoadingButtonInstance, type LoadingButtonOptions, type LoadingState } from './engine';

export interface LoadingButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>, Omit<LoadingButtonOptions, 'action'> {
  /** Runs on click; its promise drives loading → success / error. */
  action?: () => unknown;
  /** Controlled state (optional): drive it yourself instead of `action`. */
  state?: LoadingState;
}

/** <LoadingButton action={save} className="mk-button">Guardar</LoadingButton>. */
export function LoadingButton({ action, state, labels, compact, resetAfter, onStateChange, className, children, type = 'button', ...props }: LoadingButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const instance = useRef<LoadingButtonInstance | null>(null);
  const run = useLatest(action);
  const change = useLatest(onStateChange);
  const key = JSON.stringify(labels ?? null);
  useIsomorphicLayoutEffect(() => {
    const created = createLoadingButton(ref.current, {
      labels,
      compact,
      resetAfter,
      action: action ? () => run.current?.() : undefined,
      onStateChange: (next) => change.current?.(next),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, compact, resetAfter, Boolean(action)]);
  useIsomorphicLayoutEffect(() => {
    if (state && instance.current && instance.current.state !== state) instance.current.setState(state);
  }, [state]);
  return (
    <button {...props} type={type} ref={ref} className={['mk-loading-button', className].filter(Boolean).join(' ')}>
      <span data-mk-loading-label="">{children}</span>
    </button>
  );
}
