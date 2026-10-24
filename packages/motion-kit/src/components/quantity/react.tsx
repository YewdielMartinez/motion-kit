'use client';
import { useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createQuantity, type QuantityOptions } from './engine';
export interface QuantityProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>, QuantityOptions {
  label?: string; decreaseLabel?: string; increaseLabel?: string; name?: string;
}
export function Quantity({ min, max, step, value, disabled, onChange, label = 'Cantidad', decreaseLabel = 'Disminuir', increaseLabel = 'Aumentar', name, className, ...props }: QuantityProps) {
  const ref = useRef<HTMLDivElement>(null);
  const edited = useRef<number | undefined>(undefined);
  const change = useLatest(onChange);
  useIsomorphicLayoutEffect(() => {
    const instance = createQuantity(ref.current, { min, max, step, value: value ?? edited.current, disabled, onChange: (n) => change.current?.(n) });
    return () => { edited.current = instance.value; instance.destroy(); };
  }, [min, max, step, value, disabled]);
  return <div {...props} ref={ref} className={['mk-quantity', className].filter(Boolean).join(' ')} role="group" aria-label={label}>
    <button type="button" data-mk-quantity-decrease aria-label={decreaseLabel}>−</button>
    <input data-mk-quantity-input type="number" aria-label={label} name={name} defaultValue={value ?? min ?? 1} disabled={disabled} />
    <button type="button" data-mk-quantity-increase aria-label={increaseLabel}>+</button>
  </div>;
}
