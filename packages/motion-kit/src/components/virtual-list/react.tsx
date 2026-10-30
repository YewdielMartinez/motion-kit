'use client';
import { forwardRef, useImperativeHandle, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode, type Ref } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import type { VirtualRange } from '../../core/virtual';
import { createVirtualList, type VirtualKey, type VirtualListInstance, type VirtualListOptions, type VirtualScrollOptions } from './engine';

export interface VirtualListProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'>, Omit<VirtualListOptions<T>, 'items' | 'renderItem' | 'onRange'> {
  items: T[];
  /** A row's content; without it, its text. */
  renderItem?: (item: T, index: number) => ReactNode;
}

export interface VirtualListHandle {
  scrollToIndex(index: number, options?: VirtualScrollOptions): void;
}

const keyFor = <T,>(getKey: VirtualListOptions<T>['getKey'], item: T, index: number): VirtualKey => {
  if (getKey) return getKey(item, index);
  const id = item && typeof item === 'object' ? (item as { id?: unknown }).id : undefined;
  return typeof id === 'string' || typeof id === 'number' ? id : index;
};

/**
 * <VirtualList items={rows} itemHeight={44} renderItem={(row) => <Row {...row} />} selectable="multiple" />.
 * React renders only the rows in view; the engine adopts its viewport, and places, measures and picks the rows.
 */
function VirtualListInner<T>(
  { items, renderItem, itemHeight, estimatedHeight, overscan, itemText, getKey, selectable, selected, label, emptyLabel, locale, onSelect, onActivate, onEndReached, className, ...props }: VirtualListProps<T>,
  handle: Ref<VirtualListHandle>,
) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<VirtualListInstance<T> | null>(null);
  const [range, setRange] = useState<VirtualRange>({ start: 0, end: 0 });
  const shown = useRef(items);
  const select = useLatest(onSelect);
  const activate = useLatest(onActivate);
  const more = useLatest(onEndReached);
  const text = useLatest(itemText);
  const key = useLatest(getKey);
  useImperativeHandle(handle, () => ({ scrollToIndex: (index, options) => instance.current?.scrollToIndex(index, options) }), []);
  const custom = Boolean(renderItem);
  useIsomorphicLayoutEffect(() => {
    const created = createVirtualList<T>(ref.current, {
      items: shown.current,
      itemHeight,
      estimatedHeight,
      overscan,
      selectable,
      selected,
      label,
      emptyLabel,
      locale,
      itemText: itemText ? (item) => text.current?.(item) ?? '' : undefined,
      getKey: (item, index) => keyFor(key.current, item, index),
      onSelect: (keys, chosen) => select.current?.(keys, chosen),
      onActivate: (item, index) => activate.current?.(item, index),
      onEndReached: onEndReached ? () => more.current?.() : undefined,
      onRange: custom ? setRange : undefined,
    });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemHeight, estimatedHeight, overscan, String(selectable), label, emptyLabel, locale, custom, Boolean(onEndReached), Boolean(itemText)]);
  useIsomorphicLayoutEffect(() => {
    if (shown.current === items) return;
    shown.current = items;
    instance.current?.setItems(items);
  }, [items]);
  const selectedKey = JSON.stringify(selected ?? null);
  useIsomorphicLayoutEffect(() => {
    if (selected && instance.current && JSON.stringify(instance.current.selected) !== JSON.stringify(selected)) instance.current.select(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);
  // After React drew the window: place and measure it.
  useIsomorphicLayoutEffect(() => {
    if (custom) instance.current?.refresh();
  });
  return (
    <div {...props} ref={ref} className={['mk-virtual-list', className].filter(Boolean).join(' ')}>
      <div data-mk-vl-viewport="">
        <div data-mk-vl-spacer="">
          {renderItem
            ? items.slice(range.start, Math.min(range.end, items.length)).map((item, i) => {
                const index = range.start + i;
                return (
                  <div key={keyFor(getKey, item, index)} data-mk-vl-item="" data-index={index}>
                    {renderItem(item, index)}
                  </div>
                );
              })
            : null}
        </div>
      </div>
    </div>
  );
}

export const VirtualList = forwardRef(VirtualListInner) as <T>(props: VirtualListProps<T> & { ref?: Ref<VirtualListHandle> }) => ReactElement;
