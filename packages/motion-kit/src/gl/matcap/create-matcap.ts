import { createShaderEffect, type ShaderEffectInstance, type ShaderEffectOptions } from '../shared/create-shader-effect';
import { matcapFragment } from './shader';

export type MatcapOptions = ShaderEffectOptions;
export type MatcapInstance = ShaderEffectInstance;
export const createMatcap = (root: HTMLElement | null, options: MatcapOptions = {}): MatcapInstance =>
  createShaderEffect(root, matcapFragment, { amount: 0.15, ...options });
