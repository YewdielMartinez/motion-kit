'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createWords, type WordsOptions } from '../recipes/words/create-words';

export const useWords = (ref: RefObject<HTMLElement | null>, options?: WordsOptions, deps?: DependencyList) =>
  useRecipe(ref, createWords, options, deps);
