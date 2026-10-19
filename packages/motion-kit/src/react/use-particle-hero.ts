'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createParticleHero, type ParticleHeroOptions } from '../gl/particle-hero/create-particle-hero';

/** iyo.ai's particle hero (WebGL2, Canvas2D fallback). The canvas joins the ref's element. */
export const useParticleHero = (ref: RefObject<HTMLElement | null>, options?: ParticleHeroOptions, deps?: DependencyList) =>
  useRecipe(ref, createParticleHero, options, deps);
