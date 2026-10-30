'use client';
import { Children, forwardRef, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createResizablePanel, type ResizablePanelInstance, type ResizablePanelOptions } from './engine';

export interface ResizablePanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onResize'>, ResizablePanelOptions {}

export type ResizablePanelHandle = Pick<ResizablePanelInstance, 'setSizes' | 'collapse' | 'expand' | 'toggle' | 'reset'>;

/**
 * <ResizablePanel sizes={[25, 75]} collapsible={[0]} onResizeEnd={save}><aside /><main /></ResizablePanel>.
 * New `sizes` glide there; adding or taking away a panel starts it again.
 */
export const ResizablePanel = forwardRef<ResizablePanelHandle, ResizablePanelProps>(function ResizablePanel(
  { orientation, sizes, min, max, collapsible, collapsed, step, storageKey, handleButtons, labels, onResize, onResizeEnd, onCollapse, className, children, ...props },
  handle,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ResizablePanelInstance | null>(null);
  const resize = useLatest(onResize);
  const resizeEnd = useLatest(onResizeEnd);
  const collapse = useLatest(onCollapse);
  const shown = useRef(sizes);
  useImperativeHandle(
    handle,
    () => ({
      setSizes: (next, animate) => instance.current?.setSizes(next, animate),
      collapse: (index) => instance.current?.collapse(index),
      expand: (index) => instance.current?.expand(index),
      toggle: (index) => instance.current?.toggle(index),
      reset: () => instance.current?.reset(),
    }),
    [],
  );
  const count = Children.count(children);
  useIsomorphicLayoutEffect(() => {
    const created = createResizablePanel(ref.current, {
      orientation,
      sizes: shown.current,
      min,
      max,
      collapsible,
      collapsed,
      step,
      storageKey,
      handleButtons,
      labels,
      onResize: (next) => resize.current?.(next),
      onResizeEnd: (next) => resizeEnd.current?.(next),
      onCollapse: (index, shut) => collapse.current?.(index, shut),
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, min, max, String(collapsible), step, storageKey, handleButtons, String(labels)]);
  useIsomorphicLayoutEffect(() => {
    if (orientation) instance.current?.setOrientation(orientation);
  }, [orientation]);
  const sizesKey = JSON.stringify(sizes ?? null);
  useIsomorphicLayoutEffect(() => {
    if (!sizes || JSON.stringify(shown.current ?? null) === sizesKey) return;
    shown.current = sizes;
    instance.current?.setSizes(sizes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizesKey]);
  return (
    <div {...props} ref={ref} className={['mk-resizable-panel', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
});
