'use client';
import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createFilmHero, type FilmHeroOptions } from '../recipes/film-hero/create-film-hero';
export const useFilmHero = (ref: RefObject<HTMLElement | null>, options?: FilmHeroOptions, deps?: DependencyList) =>
  useRecipe(ref, createFilmHero, options, deps);
