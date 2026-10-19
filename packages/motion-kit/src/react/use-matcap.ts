'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createMatcap, type MatcapOptions } from '../gl/matcap/create-matcap';

export const useMatcap = (ref: RefObject<HTMLElement | null>, options?: MatcapOptions, deps?: DependencyList) =>
  useRecipe(ref, createMatcap, options, deps);
