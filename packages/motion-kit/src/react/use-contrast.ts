'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createContrast, type ContrastOptions } from '../recipes/contrast/create-contrast';

/** Siena's header contrast from the section under it. */
export const useContrast = (ref: RefObject<HTMLElement | null>, options?: ContrastOptions, deps?: DependencyList) =>
  useRecipe(ref, createContrast, options, deps);
