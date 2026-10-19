'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createReveal, type RevealRecipeOptions } from '../recipes/reveal/create-reveal';

export const useReveal = (ref: RefObject<HTMLElement | null>, options?: RevealRecipeOptions, deps?: DependencyList) =>
  useRecipe(ref, createReveal, options, deps);
