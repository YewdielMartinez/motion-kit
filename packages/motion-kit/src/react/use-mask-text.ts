'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createMaskText, type MaskTextOptions } from '../recipes/mask-text/create-mask-text';

/** Masked lines / words / letters rising into view (OFFFICE). */
export const useMaskText = (ref: RefObject<HTMLElement | null>, options?: MaskTextOptions, deps?: DependencyList) =>
  useRecipe(ref, createMaskText, options, deps);
