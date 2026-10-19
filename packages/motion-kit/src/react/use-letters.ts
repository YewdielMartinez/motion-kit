'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createLetters, type LettersOptions } from '../recipes/letters/create-letters';

/** Dousan's hero letters (scale on hover or pastel blink). */
export const useLetters = (ref: RefObject<HTMLElement | null>, options?: LettersOptions, deps?: DependencyList) =>
  useRecipe(ref, createLetters, options, deps);
