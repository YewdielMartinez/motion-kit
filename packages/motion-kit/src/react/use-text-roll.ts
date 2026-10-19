'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createTextRoll, type TextRollOptions } from '../recipes/text-roll/create-text-roll';

/** Siena's slot title. `.current.play()` spins it. */
export const useTextRoll = (ref: RefObject<HTMLElement | null>, options?: TextRollOptions, deps?: DependencyList) =>
  useRecipe(ref, createTextRoll, options, deps);
