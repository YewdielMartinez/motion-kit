'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createRepelBento, type RepelBentoOptions } from '../recipes/repel-bento/create-repel-bento';

export const useRepelBento = (ref: RefObject<HTMLElement | null>, options?: RepelBentoOptions, deps?: DependencyList) =>
  useRecipe(ref, createRepelBento, options, deps);
