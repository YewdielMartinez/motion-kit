'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createInfiniteReel, type InfiniteReelOptions } from '../recipes/infinite-reel/create-infinite-reel';

export const useInfiniteReel = (ref: RefObject<HTMLElement | null>, options?: InfiniteReelOptions, deps?: DependencyList) =>
  useRecipe(ref, createInfiniteReel, options, deps);
