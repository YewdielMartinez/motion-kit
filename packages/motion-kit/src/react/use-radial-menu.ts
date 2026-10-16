'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createRadialMenu, type RadialMenuOptions } from '../recipes/radial-menu/create-radial-menu';

export function useRadialMenu(ref: RefObject<HTMLElement | null>, options: RadialMenuOptions = {}, deps?: DependencyList) {
  const onToggle = useLatest(options.onToggle);
  return useRecipe(ref, createRadialMenu, { ...options, onToggle: (open) => onToggle.current?.(open) }, deps);
}
