'use client';
import { useRef, type RefObject } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import type { Instance } from '../../core/types';

interface Updatable<O> extends Instance {
  update(options: O): void;
}

/**
 * The React side of the round and flow charts: the engine is created once and
 * data changes are pushed with update(), so the chart glides instead of being
 * drawn again. `data` is compared as JSON; callbacks always call the latest.
 */
export function useChart<O extends object, I extends Updatable<O>>(
  create: (root: HTMLElement | null, options: O) => I,
  data: O,
  callbacks: { formatValue?: (value: number) => string; onSelect?: (...args: never[]) => void },
  instanceRef?: { current: I | null },
): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<I | null>(null);
  const format = useLatest(callbacks.formatValue);
  const select = useLatest(callbacks.onSelect);
  const formatted = callbacks.formatValue !== undefined;
  const key = JSON.stringify(data);
  const latest = useLatest(data);
  const options = (): O => ({
    ...latest.current,
    formatValue: formatted ? (value: number) => format.current?.(value) ?? String(value) : undefined,
    onSelect: (...args: never[]) => (select.current as ((...a: never[]) => void) | undefined)?.(...args),
  });
  useIsomorphicLayoutEffect(() => {
    const created = create(ref.current, options());
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // Created once; data is pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const first = useRef(true);
  useIsomorphicLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    instance.current?.update(options());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, formatted]);
  return ref;
}
