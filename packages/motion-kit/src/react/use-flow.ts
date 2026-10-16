'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createFlow, type FlowOptions } from '../recipes/flow/create-flow';

export const useFlow = (ref: RefObject<HTMLElement | null>, options?: FlowOptions, deps?: DependencyList) =>
  useRecipe(ref, createFlow, options, deps);
