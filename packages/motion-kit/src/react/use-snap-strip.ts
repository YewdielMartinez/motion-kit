'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createSnapStrip, type SnapStripOptions } from '../recipes/snap-strip/create-snap-strip';

/** iyo.ai's phone cards: an autoplaying scroll-snap strip. */
export const useSnapStrip = (ref: RefObject<HTMLElement | null>, options?: SnapStripOptions, deps?: DependencyList) =>
  useRecipe(ref, createSnapStrip, options, deps);
