'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createRotator, type RotatorOptions } from '../recipes/rotator/create-rotator';

export function useRotator(ref: RefObject<HTMLElement | null>, options: RotatorOptions = {}, deps?: DependencyList) {
  const callback = useLatest(options.onChange);
  return useRecipe(ref, createRotator, { ...options, onChange: (index) => callback.current?.(index) }, deps);
}
