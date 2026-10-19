'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createDragRuler, type DragRulerOptions } from '../recipes/drag-ruler/create-drag-ruler';

export function useDragRuler(ref: RefObject<HTMLElement | null>, options: DragRulerOptions = {}, deps?: DependencyList) {
  const callback = useLatest(options.onChange);
  return useRecipe(ref, createDragRuler, { ...options, onChange: (value) => callback.current?.(value) }, deps);
}
