'use client';
import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import type { DialogVariant } from '../dialog/engine';
import { Menu } from '../menu/react';
import { createContextMenu, type ContextMenuInstance } from './engine';

export interface ContextMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** The options: <ContextMenu.Item value="…">, <ContextMenu.Separator />. */
  menu: ReactNode;
  /** Accessible name of the menu. */
  label?: string;
  onSelect?: (value: string, item: HTMLElement) => void;
  onOpenChange?: (open: boolean) => void;
  closeOnSelect?: boolean;
  overrideEditable?: boolean;
  longPress?: number;
  variant?: Exclude<DialogVariant, 'sheet' | 'drawer'>;
  instanceRef?: { current: ContextMenuInstance | null };
}

function Root({ menu, label = 'Acciones', onSelect, onOpenChange, closeOnSelect = true, overrideEditable, longPress, variant, instanceRef, className, children, ...props }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const select = useLatest(onSelect);
  const change = useLatest(onOpenChange);
  useIsomorphicLayoutEffect(() => {
    const created = createContextMenu(ref.current, {
      closeOnSelect,
      overrideEditable,
      longPress,
      variant,
      onSelect: (value, item) => select.current?.(value, item),
      onOpenChange: (open) => change.current?.(open),
    });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeOnSelect, overrideEditable, longPress, variant]);
  return (
    <div {...props} ref={ref} className={['mk-context-menu', className].filter(Boolean).join(' ')} data-mk-context-trigger="">
      {children}
      <dialog data-mk-context-menu="" className="mk-dialog mk-menu" aria-label={label}>
        {menu}
      </dialog>
    </div>
  );
}

/**
 * context menu for React: the children are the area that answers a right click,
 * Menu key, Shift+F10 or long press; `menu` holds the options.
 * <ContextMenu menu={<><ContextMenu.Item value="rename">Renombrar</ContextMenu.Item><ContextMenu.Separator /></>} onSelect={run}>…</ContextMenu>
 */
export const ContextMenu = Object.assign(Root, { Item: Menu.Item, Separator: Menu.Separator });
