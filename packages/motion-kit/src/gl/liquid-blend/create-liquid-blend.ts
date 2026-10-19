import { createShaderEffect, type ShaderEffectInstance, type ShaderEffectOptions } from '../shared/create-shader-effect';
import { liquidFragment } from './shader';

export type LiquidBlendOptions = ShaderEffectOptions;
export type LiquidBlendInstance = ShaderEffectInstance;
export const createLiquidBlend = (root: HTMLElement | null, options: LiquidBlendOptions = {}): LiquidBlendInstance =>
  createShaderEffect(root, liquidFragment, { amount: 0.15, ...options });
