'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createDockPill, type DockPillOptions } from '../recipes/dock-pill/create-dock-pill';

export function useDockPill(ref: RefObject<HTMLElement | null>, options: DockPillOptions = {}, deps?: DependencyList) {
  const callback = useLatest(options.onSelect);
  return useRecipe(ref, createDockPill, { ...options, onSelect: (index, item) => callback.current?.(index, item) }, deps);
}
