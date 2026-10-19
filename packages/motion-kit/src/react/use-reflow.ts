'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createReflow, type ReflowOptions } from '../recipes/reflow/create-reflow';

/** Call `.current.capture()` before the state change and `.current.play()` in a layout effect after it. */
export const useReflow = (ref: RefObject<HTMLElement | null>, options?: ReflowOptions, deps?: DependencyList) =>
  useRecipe(ref, createReflow, options, deps);
