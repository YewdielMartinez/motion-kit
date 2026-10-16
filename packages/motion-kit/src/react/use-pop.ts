'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createPop, type PopOptions } from '../recipes/pop/create-pop';

export const usePop = (ref: RefObject<HTMLElement | null>, options?: PopOptions, deps?: DependencyList) =>
  useRecipe(ref, createPop, options, deps);
