'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createLiquidBlend, type LiquidBlendOptions } from '../gl/liquid-blend/create-liquid-blend';

export const useLiquidBlend = (ref: RefObject<HTMLElement | null>, options?: LiquidBlendOptions, deps?: DependencyList) =>
  useRecipe(ref, createLiquidBlend, options, deps);
