'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createPile, type PileOptions } from '../recipes/pile/create-pile';

export const usePile = (ref: RefObject<HTMLElement | null>, options?: PileOptions, deps?: DependencyList) =>
  useRecipe(ref, createPile, options, deps);
