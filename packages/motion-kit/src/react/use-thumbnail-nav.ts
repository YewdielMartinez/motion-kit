'use client';
import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createThumbnailNav, type ThumbnailNavOptions } from '../recipes/thumbnail-nav/create-thumbnail-nav';

export const useThumbnailNav = (ref: RefObject<HTMLElement | null>, options?: ThumbnailNavOptions, deps?: DependencyList) =>
  useRecipe(ref, createThumbnailNav, options, deps);
