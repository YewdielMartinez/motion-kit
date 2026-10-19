'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createTabs, type TabsOptions } from '../recipes/tabs/create-tabs';

export function useTabs(ref: RefObject<HTMLElement | null>, options: TabsOptions = {}, deps?: DependencyList) {
  const onSelect = useLatest(options.onSelect);
  return useRecipe(ref, createTabs, { ...options, onSelect: (index, tab) => onSelect.current?.(index, tab) }, deps);
}
