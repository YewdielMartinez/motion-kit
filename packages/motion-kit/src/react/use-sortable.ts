'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createSortable, type SortableOptions } from '../recipes/sortable/create-sortable';

/**
 * Drag to reorder a list React renders: answer `onReorder` by updating your state
 * (React moves the DOM; the engine waits for it and lands the item). `mutate` is off.
 * Changing `axis` restarts the engine; other options are read once (pass `deps`).
 */
export function useSortable(ref: RefObject<HTMLElement | null>, options: SortableOptions = {}, deps: DependencyList = []) {
  const onReorder = useLatest(options.onReorder);
  return useRecipe(
    ref,
    createSortable,
    { mutate: false, ...options, onReorder: (detail) => onReorder.current?.(detail) },
    [...deps, options.axis ?? 'auto'],
  );
}
