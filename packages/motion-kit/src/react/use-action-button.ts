'use client';
import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createActionButton, type ActionButtonOptions } from '../recipes/action-button/create-action-button';
export const useActionButton = (ref: RefObject<HTMLElement | null>, options?: ActionButtonOptions, deps?: DependencyList) =>
  useRecipe(ref, createActionButton, options, deps);
