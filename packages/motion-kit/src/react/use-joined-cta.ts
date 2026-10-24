'use client';
import type { RefObject, DependencyList } from 'react';
import { useRecipe } from './use-recipe';
import { createJoinedCta, type JoinedCtaOptions } from '../recipes/joined-cta/create-joined-cta';
export const useJoinedCta = (ref: RefObject<HTMLElement | null>, options?: JoinedCtaOptions, deps?: DependencyList) => useRecipe(ref, createJoinedCta, options, deps);
