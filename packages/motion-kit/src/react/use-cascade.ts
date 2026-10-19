'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createCascade, type CascadeOptions } from '../recipes/cascade/create-cascade';

/** Siena's reveal group: rules, fades and rises one after another. */
export const useCascade = (ref: RefObject<HTMLElement | null>, options?: CascadeOptions, deps?: DependencyList) =>
  useRecipe(ref, createCascade, options, deps);
