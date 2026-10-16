'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createStretchFooter, type StretchFooterOptions } from '../recipes/stretch-footer/create-stretch-footer';

export interface UseStretchFooterOptions extends Omit<StretchFooterOptions, 'phantom' | 'title'> {
  phantomRef?: RefObject<HTMLElement | null>;
  titleRef?: RefObject<HTMLElement | null>;
}

export function useStretchFooter(ref: RefObject<HTMLElement | null>, options: UseStretchFooterOptions = {}, deps?: DependencyList) {
  const { phantomRef, titleRef, ...rest } = options;
  return useRecipe(
    ref,
    (el) => createStretchFooter(el, { ...rest, phantom: phantomRef?.current ?? undefined, title: titleRef?.current ?? undefined }),
    undefined,
    deps,
  );
}
