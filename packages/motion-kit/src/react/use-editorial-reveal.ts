'use client';
import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createEditorialReveal, type EditorialRevealOptions } from '../recipes/editorial-reveal/create-editorial-reveal';
export function useEditorialReveal(ref: RefObject<HTMLElement | null>, options: EditorialRevealOptions = {}, deps?: DependencyList) {
  return useRecipe(ref, createEditorialReveal, options, deps);
}
