'use client';

import type { RefObject } from 'react';
import { useIsomorphicLayoutEffect, useRecipe } from './use-recipe';
import { createSlotText, type SlotTextOptions } from '../recipes/slot-text/create-slot-text';

/**
 * Rolls `text` into `ref` whenever it changes. The element must render no
 * children of its own: the recipe writes the letters (see `<SlotText>`).
 */
export function useSlotText(ref: RefObject<HTMLElement | null>, text: string, options: Omit<SlotTextOptions, 'text'> = {}) {
  const instance = useRecipe(ref, createSlotText, { ...options, text });
  useIsomorphicLayoutEffect(() => {
    instance.current?.set(text);
  }, [text]);
  return instance;
}
