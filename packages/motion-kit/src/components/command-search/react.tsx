'use client';
import { useRef, type HTMLAttributes, type MutableRefObject, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createCommandSearch, type CommandItem, type CommandSearchInstance, type CommandSearchLabels } from './engine';

export interface CommandSearchProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onSelect' | 'children'> {
  items: CommandItem[];
  placeholder?: string;
  emptyLabel?: string;
  label?: string;
  shortcut?: boolean;
  limit?: number;
  /** false: the items are server results, shown as given (no filtering or reordering). */
  filter?: boolean;
  /** Mark the matched letters (default: the value of `filter`). */
  highlight?: boolean;
  /** Spinner in the field, skeleton rows instead of the empty state, aria-busy. Updates in place. */
  loading?: boolean;
  /** ms of quiet typing before onQueryChange (default 0). */
  debounce?: number;
  /** Texts for another language (see CommandSearchLabels). */
  labels?: CommandSearchLabels;
  /** The trigger's content (default: «Buscar» and the shortcut). null hides the trigger. */
  trigger?: ReactNode;
  onQueryChange?: (query: string) => void;
  onSelect?: (item: CommandItem) => void;
  onOpenChange?: (open: boolean) => void;
  instanceRef?: MutableRefObject<CommandSearchInstance | null>;
}

/** <CommandSearch items={commands} onSelect={(item) => navigate(item.id)} />: ⌘K / Ctrl+K or the trigger opens it. */
export function CommandSearch({
  items,
  placeholder,
  emptyLabel,
  label,
  shortcut,
  limit,
  filter,
  highlight,
  loading,
  debounce,
  labels,
  trigger,
  onQueryChange,
  onSelect,
  onOpenChange,
  instanceRef,
  className,
  ...props
}: CommandSearchProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const instance = useRef<CommandSearchInstance | null>(null);
  const select = useLatest(onSelect);
  const change = useLatest(onOpenChange);
  const query = useLatest(onQueryChange);
  const latest = useLatest(items);
  const busy = useLatest(loading);
  const labelsKey = JSON.stringify(labels ?? {});
  useIsomorphicLayoutEffect(() => {
    const created = createCommandSearch(ref.current, {
      items: latest.current,
      placeholder,
      emptyLabel,
      label,
      shortcut,
      limit,
      filter,
      highlight,
      debounce,
      loading: Boolean(busy.current),
      labels: labels ? { ...labels } : undefined,
      onQueryChange: (text) => query.current?.(text),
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
  }, [placeholder, emptyLabel, label, shortcut, limit, filter, highlight, debounce, labelsKey]);
  // New results (a new array, even with the same content) update in place: the query and the focus stay.
  const key = JSON.stringify(items);
  const lastKey = useRef<string | null>(null);
  const lastInstance = useRef<CommandSearchInstance | null>(null);
  useIsomorphicLayoutEffect(() => {
    // The engine was just built with these items: no second render of the same list.
    if (lastInstance.current === instance.current && lastKey.current === key) return;
    if (lastInstance.current === instance.current) instance.current?.setItems(latest.current);
    lastKey.current = key;
    lastInstance.current = instance.current;
  });
  useIsomorphicLayoutEffect(() => {
    instance.current?.setLoading(Boolean(loading));
  }, [loading]);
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
