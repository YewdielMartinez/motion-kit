'use client';
import { useRef, type CSSProperties, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createCreditCard, type CreditCardInstance, type CreditCardOptions } from './engine';

export interface CreditCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'>, CreditCardOptions {
  instanceRef?: MutableRefObject<CreditCardInstance | null>;
  /** Card and fields width in px (CSS --mk-card-width, default 352). */
  cardWidth?: number;
  /** Card corner radius in px (CSS --mk-card-radius, default 20). */
  radius?: number;
  /** Text on the card (CSS --mk-card-text). */
  textColor?: string;
}

/**
 * <CreditCard onComplete={() => setReady(true)} /> inside a <form>: the engine makes the card and the
 * native cc-* fields; the app reads the form when it submits. Callbacks carry no card data.
 * Changing labels, names, tilt, morph or waveDuration recreates the engine and keeps what was typed.
 */
export function CreditCard({ labels, names, tilt, morph, waveDuration, cardWidth, radius, textColor, onChange, onComplete, instanceRef, className, style, ...props }: CreditCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const typed = useRef<CreditCardInstance['values'] | null>(null);
  const change = useLatest(onChange);
  const complete = useLatest(onComplete);
  const key = JSON.stringify([labels ?? {}, names ?? {}]);
  useIsomorphicLayoutEffect(() => {
    const created = createCreditCard(ref.current, {
      labels,
      names,
      tilt,
      morph,
      waveDuration,
      onChange: (state) => change.current?.(state),
      onComplete: () => complete.current?.(),
    });
    if (typed.current) created.setValues(typed.current, false);
    if (instanceRef) instanceRef.current = created;
    return () => {
      typed.current = created.values;
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // labels and names are compared by content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tilt, morph, waveDuration]);
  const vars = {
    '--mk-card-width': cardWidth === undefined ? undefined : `${cardWidth}px`,
    '--mk-card-radius': radius === undefined ? undefined : `${radius}px`,
    '--mk-card-text': textColor,
  } as CSSProperties;
  return <div {...props} ref={ref} className={['mk-credit-card', className].filter(Boolean).join(' ')} style={{ ...vars, ...style }} />;
}
