import { createShaderEffect, type ShaderEffectInstance, type ShaderEffectOptions } from '../shared/create-shader-effect';
import { grainFragment } from './shader';

export type ShaderGrainOptions = ShaderEffectOptions;
export type ShaderGrainInstance = ShaderEffectInstance;
export const createShaderGrain = (root: HTMLElement | null, options: ShaderGrainOptions = {}): ShaderGrainInstance =>
  createShaderEffect(root, grainFragment, { amount: 0.07, ...options });
