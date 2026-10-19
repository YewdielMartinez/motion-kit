'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createDepthGrid, type DepthGridOptions } from '../recipes/depth-grid/create-depth-grid';

/** grid gathering from depth as it scrolls. */
export const useDepthGrid = (ref: RefObject<HTMLElement | null>, options?: DepthGridOptions, deps?: DependencyList) =>
  useRecipe(ref, createDepthGrid, options, deps);
