'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createFitText, type FitTextOptions } from '../recipes/fit-text/create-fit-text';

export const useFitText = (ref: RefObject<HTMLElement | null>, options?: FitTextOptions, deps?: DependencyList) =>
  useRecipe(ref, createFitText, options, deps);
