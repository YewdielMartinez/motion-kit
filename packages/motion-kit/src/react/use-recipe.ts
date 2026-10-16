'use client';

import { useEffect, useLayoutEffect, useRef, type DependencyList, type RefObject } from 'react';
import type { Instance } from '../core/types';

/** useLayoutEffect in the browser (no flash), useEffect during SSR (no warning). */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Create a recipe on `ref.current` after mount and destroy it on unmount or when
 * `deps` change. Returns a ref holding the live instance (controls like `next()`).
 */
export function useRecipe<I extends Instance, O>(
  ref: RefObject<HTMLElement | null>,
  factory: (el: HTMLElement | null, options?: O) => I,
  options?: O,
  deps: DependencyList = [],
): RefObject<I | null> {
  const instance = useRef<I | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = factory(ref.current, options);
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // Options are read once per creation; pass `deps` to recreate when they change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return instance;
}

/** Keep the latest callback in a ref so recipes do not restart on every render. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
