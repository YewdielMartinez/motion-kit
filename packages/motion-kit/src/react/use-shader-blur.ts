'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createShaderBlur, type ShaderBlurOptions } from '../gl/shader-blur/create-shader-blur';

export const useShaderBlur = (ref: RefObject<HTMLElement | null>, options?: ShaderBlurOptions, deps?: DependencyList) =>
  useRecipe(ref, createShaderBlur, options, deps);
