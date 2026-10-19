'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createParallax, type ParallaxOptions } from '../recipes/parallax/create-parallax';

/** Siena's photo parallax inside its frame. */
export const useParallax = (ref: RefObject<HTMLElement | null>, options?: ParallaxOptions, deps?: DependencyList) =>
  useRecipe(ref, createParallax, options, deps);
