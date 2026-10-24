'use client';
import type { RefObject, DependencyList } from 'react';
import { useRecipe } from './use-recipe';
import { createSticker, type StickerOptions } from '../recipes/sticker/create-sticker';
export const useSticker = (ref: RefObject<HTMLElement | null>, options?: StickerOptions, deps?: DependencyList) => useRecipe(ref, createSticker, options, deps);
