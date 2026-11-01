'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createAddToCart, type AddToCartInstance, type AddToCartOptions } from './engine';

export interface AddToCartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onAdd'>, AddToCartOptions {
  instanceRef?: MutableRefObject<AddToCartInstance | null>;
}

/** <AddToCart target="#carrito" onAdd={setCount}><button className="mk-button">Agregar</button></AddToCart>. */
export function AddToCart({ target, image, quantity, count, label, onAdd, onLand, instanceRef, className, children, ...props }: AddToCartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const add = useLatest(onAdd);
  const landed = useLatest(onLand);
  useIsomorphicLayoutEffect(() => {
    const created = createAddToCart(ref.current, { target, image, quantity, count, label, onAdd: (n) => add.current?.(n), onLand: (n) => landed.current?.(n) });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeof target === 'string' ? target : null, typeof image === 'string' ? image : null, quantity, label]);
  return (
    <div {...props} ref={ref} className={['mk-add-to-cart', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
