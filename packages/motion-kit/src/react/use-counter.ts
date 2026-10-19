'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createCounter, type CounterOptions } from '../recipes/counter/create-counter';

export const useCounter = (ref: RefObject<HTMLElement | null>, options?: CounterOptions, deps?: DependencyList) =>
  useRecipe(ref, createCounter, options, deps);
