'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createFrameZoom, type FrameZoomOptions } from '../recipes/frame-zoom/create-frame-zoom';

/** Siena's video mask: frame and picture scale in opposite directions. */
export const useFrameZoom = (ref: RefObject<HTMLElement | null>, options?: FrameZoomOptions, deps?: DependencyList) =>
  useRecipe(ref, createFrameZoom, options, deps);
