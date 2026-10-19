'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createShaderGrain, type ShaderGrainOptions } from '../gl/shader-grain/create-shader-grain';

export const useShaderGrain = (ref: RefObject<HTMLElement | null>, options?: ShaderGrainOptions, deps?: DependencyList) =>
  useRecipe(ref, createShaderGrain, options, deps);
