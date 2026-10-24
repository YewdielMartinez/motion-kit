'use client';
import type { RefObject, DependencyList } from 'react';
import { useRecipe } from './use-recipe';
import { createWeightHover, type WeightHoverOptions } from '../recipes/weight-hover/create-weight-hover';
export const useWeightHover = (ref: RefObject<HTMLElement | null>, options?: WeightHoverOptions, deps?: DependencyList) => useRecipe(ref, createWeightHover, options, deps);
