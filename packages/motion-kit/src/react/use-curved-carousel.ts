'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createCurvedCarousel, type CurvedCarouselOptions } from '../recipes/curved-carousel/create-curved-carousel';

export function useCurvedCarousel(ref: RefObject<HTMLElement | null>, options: CurvedCarouselOptions = {}, deps?: DependencyList) {
  const onSelect = useLatest(options.onSelect);
  return useRecipe(ref, createCurvedCarousel, { ...options, onSelect: (index, slide) => onSelect.current?.(index, slide) }, deps);
}
