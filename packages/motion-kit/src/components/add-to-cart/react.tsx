'use client';
import { useRef, type HTMLAttributes, type MutableRefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createAddToCart, type AddToCartInstance, type AddToCartOptions } from './engine';

export interface AddToCartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onAdd'>, AddToCartOptions {
  instanceRef?: MutableRefObject<AddToCartInstance | null>;
}

/** <AddToCart target="#carrito" onAdd={setCount}><button className="mk-button">Agregar</button></AddToCart>. */
export function AddToCart({ target, image, quantity, count, label, variant, dot, onAdd, onLand, instanceRef, className, children, ...props }: AddToCartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const add = useLatest(onAdd);
  const landed = useLatest(onLand);
  const instance = useRef<AddToCartInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createAddToCart(ref.current, { target, image, quantity, count, label, variant, dot, onAdd: (n) => add.current?.(n), onLand: (n) => landed.current?.(n) });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeof target === 'string' ? target : null, typeof image === 'string' ? image : null, quantity, label]);
  // The variant changes in place: flights in the air finish, the next click uses the new one.
  useIsomorphicLayoutEffect(() => { instance.current?.setVariant(variant ?? 'box'); }, [variant]);
  useIsomorphicLayoutEffect(() => { instance.current?.setDot(dot ?? 'plain'); }, [dot]);
  useIsomorphicLayoutEffect(() => { if (count !== undefined) instance.current?.setCount(count); }, [count]);
  return (
    <div {...props} ref={ref} className={['mk-add-to-cart', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
