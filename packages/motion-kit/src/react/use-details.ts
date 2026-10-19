'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createDetails } from '../recipes/details/create-details';

export const useDetails = (ref: RefObject<HTMLElement | null>, deps?: DependencyList) => useRecipe(ref, createDetails, undefined, deps);
