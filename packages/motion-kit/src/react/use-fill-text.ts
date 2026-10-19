'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createFillText, type FillTextOptions } from '../recipes/fill-text/create-fill-text';

/** iyo.ai's fill-text: letters fill in as the text scrolls up. */
export const useFillText = (ref: RefObject<HTMLElement | null>, options?: FillTextOptions, deps?: DependencyList) =>
  useRecipe(ref, createFillText, options, deps);
