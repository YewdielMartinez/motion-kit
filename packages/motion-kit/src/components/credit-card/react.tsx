'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createCreditCard, type CreditCardInstance, type CreditCardOptions } from './engine';

export interface CreditCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'>, CreditCardOptions {
  instanceRef?: MutableRefObject<CreditCardInstance | null>;
}

/**
 * <CreditCard onComplete={() => setReady(true)} /> inside a <form>: the engine makes the card and the
 * native cc-* fields; the app reads the form when it submits. Callbacks carry no card data.
 */
export function CreditCard({ labels, names, tilt, onChange, onComplete, instanceRef, className, ...props }: CreditCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const change = useLatest(onChange);
  const complete = useLatest(onComplete);
  const key = JSON.stringify([labels ?? {}, names ?? {}]);
  useIsomorphicLayoutEffect(() => {
    const created = createCreditCard(ref.current, {
      labels,
      names,
      tilt,
      onChange: (state) => change.current?.(state),
      onComplete: () => complete.current?.(),
    });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // labels and names are compared by content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tilt]);
  return <div {...props} ref={ref} className={['mk-credit-card', className].filter(Boolean).join(' ')} />;
}
