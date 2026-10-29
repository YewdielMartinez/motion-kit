'use client';
import { useRef, type HTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createCommandSearch, type CommandItem, type CommandSearchInstance } from './engine';

export interface CommandSearchProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onSelect' | 'children'> {
  items: CommandItem[];
  placeholder?: string;
  emptyLabel?: string;
  label?: string;
  shortcut?: boolean;
  limit?: number;
  /** The trigger's content (default: «Buscar» and the shortcut). null hides the trigger. */
  trigger?: ReactNode;
  onSelect?: (item: CommandItem) => void;
  onOpenChange?: (open: boolean) => void;
  instanceRef?: MutableRefObject<CommandSearchInstance | null>;
}

/** <CommandSearch items={commands} onSelect={(item) => navigate(item.id)} />: ⌘K / Ctrl+K or the trigger opens it. */
export function CommandSearch({ items, placeholder, emptyLabel, label, shortcut, limit, trigger, onSelect, onOpenChange, instanceRef, className, ...props }: CommandSearchProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const instance = useRef<CommandSearchInstance | null>(null);
  const select = useLatest(onSelect);
  const change = useLatest(onOpenChange);
  const latest = useLatest(items);
  useIsomorphicLayoutEffect(() => {
    const created = createCommandSearch(ref.current, {
      items: latest.current,
      placeholder,
      emptyLabel,
      label,
      shortcut,
      limit,
      onSelect: (item) => select.current?.(item),
      onOpenChange: (open) => change.current?.(open),
    });
    instance.current = created;
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      instance.current = null;
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder, emptyLabel, label, shortcut, limit]);
  const key = JSON.stringify(items);
  useIsomorphicLayoutEffect(() => {
    instance.current?.setItems(latest.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <span {...props} ref={ref} className={['mk-command-search', className].filter(Boolean).join(' ')}>
      {trigger === null ? null : (
        <button type="button" data-mk-command-open="" aria-haspopup="dialog">
          {trigger ?? (
            <>
              <span>Buscar…</span>
              <kbd aria-hidden="true">⌘K</kbd>
            </>
          )}
        </button>
      )}
    </span>
  );
}
