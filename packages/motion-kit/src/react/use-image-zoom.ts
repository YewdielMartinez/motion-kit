'use client';
import type { RefObject, DependencyList } from 'react';
import { useRecipe } from './use-recipe';
import { createImageZoom, type ImageZoomOptions } from '../recipes/image-zoom/create-image-zoom';
export const useImageZoom = (ref: RefObject<HTMLElement | null>, options?: ImageZoomOptions, deps?: DependencyList) => useRecipe(ref, createImageZoom, options, deps);
