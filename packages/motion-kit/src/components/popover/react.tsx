'use client';
import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createPopover, type PopoverInstance, type PopoverOptions } from './engine';

export interface PopoverProps extends Omit<HTMLAttributes<HTMLDivElement>, 'content'>, PopoverOptions {
  /** The control that opens it (a button). */
  trigger: ReactNode;
  /** Controlled open state (optional). */
  open?: boolean;
  /** Extra class for the panel. */
  panelClassName?: string;
}

export interface PopoverHandle {
  open(): void;
  close(): void;
}

/** <Popover trigger={<button>Filtros</button>}>…</Popover>: the panel grows out of the trigger. */
export const Popover = forwardRef<PopoverHandle, PopoverProps>(function Popover({ trigger, open, label, onOpenChange, panelClassName, className, children, ...props }, handle) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<PopoverInstance | null>(null);
  const change = useLatest(onOpenChange);
  useImperativeHandle(handle, () => ({ open: () => instance.current?.open(), close: () => instance.current?.close() }), []);
  useIsomorphicLayoutEffect(() => {
    const created = createPopover(ref.current, { label, onOpenChange: (value) => change.current?.(value) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);
  useIsomorphicLayoutEffect(() => {
    if (open === undefined || !instance.current || instance.current.isOpen === open) return;
    if (open) instance.current.open();
    else instance.current.close();
  }, [open]);
  return (
    <div {...props} ref={ref} className={['mk-popover', className].filter(Boolean).join(' ')}>
      <span data-mk-popover-trigger-slot="" style={{ display: 'contents' }}>
        {trigger}
      </span>
      <dialog data-mk-popover-panel="" className={panelClassName}>
        {children}
      </dialog>
    </div>
  );
});
