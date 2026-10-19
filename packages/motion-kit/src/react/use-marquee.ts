'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createMarquee, type MarqueeOptions } from '../recipes/marquee/create-marquee';

/** Siena's seamless marquee. */
export const useMarquee = (ref: RefObject<HTMLElement | null>, options?: MarqueeOptions, deps?: DependencyList) =>
  useRecipe(ref, createMarquee, options, deps);
