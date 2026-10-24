'use client';
import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createTrailer, type TrailerOptions } from '../components/trailer/engine';
export const useTrailer = (ref: RefObject<HTMLElement | null>, options?: TrailerOptions, deps?: DependencyList) =>
  useRecipe(ref, createTrailer, options, deps);
