'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createSplitView, type SplitViewInstance, type SplitViewOptions } from './engine';

export interface SplitViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'>, SplitViewOptions {
  /** The two areas. */
  children: [ReactNode, ReactNode];
}

export type SplitViewHandle = Pick<SplitViewInstance, 'setRatio' | 'collapse' | 'expand' | 'toggle'>;

/** <SplitView ratio={0.35} stackBelow={640} labels={['Bandeja', 'Mensaje']}><List /><Detail /></SplitView>. A new `ratio` glides there. */
export const SplitView = forwardRef<SplitViewHandle, SplitViewProps>(function SplitView(
  { orientation, ratio, min, collapsible, stackBelow, storageKey, labels, onChange, onCollapse, className, children, ...props },
  handle,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<SplitViewInstance | null>(null);
  const change = useLatest(onChange);
  const collapse = useLatest(onCollapse);
  const shown = useRef(ratio);
  useImperativeHandle(
    handle,
    () => ({
      setRatio: (next, animate) => instance.current?.setRatio(next, animate),
      collapse: (side) => instance.current?.collapse(side),
      expand: () => instance.current?.expand(),
      toggle: (side) => instance.current?.toggle(side),
    }),
    [],
  );
  useIsomorphicLayoutEffect(() => {
    const created = createSplitView(ref.current, {
      orientation,
      ratio: shown.current,
      min,
      collapsible,
      stackBelow,
      storageKey,
      labels,
      onChange: (next) => change.current?.(next),
      onCollapse: (side) => collapse.current?.(side),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orientation, min, String(collapsible), stackBelow, storageKey, String(labels)]);
  useIsomorphicLayoutEffect(() => {
    if (ratio === undefined || ratio === shown.current) return;
    shown.current = ratio;
    instance.current?.setRatio(ratio);
  }, [ratio]);
  return (
    <div {...props} ref={ref} className={['mk-split-view', className].filter(Boolean).join(' ')}>
      {children[0]}
      {children[1]}
    </div>
  );
});
