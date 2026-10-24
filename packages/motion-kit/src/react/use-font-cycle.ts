'use client';
import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createFontCycle, type FontCycleOptions } from '../recipes/font-cycle/create-font-cycle';

export const useFontCycle = (ref: RefObject<HTMLElement | null>, options?: FontCycleOptions, deps?: DependencyList) =>
  useRecipe(ref, createFontCycle, options, deps);
