import { createShaderEffect, type ShaderEffectInstance, type ShaderEffectOptions } from '../shared/create-shader-effect';
import { blurFragment } from './shader';

export type ShaderBlurOptions = ShaderEffectOptions;
export type ShaderBlurInstance = ShaderEffectInstance;
export const createShaderBlur = (root: HTMLElement | null, options: ShaderBlurOptions = {}): ShaderBlurInstance =>
  createShaderEffect(root, blurFragment, { amount: 5, ...options });
