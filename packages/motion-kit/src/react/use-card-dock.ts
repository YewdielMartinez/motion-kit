'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createCardDock, type CardDockOptions } from '../recipes/card-dock/create-card-dock';

/** iyo.ai's product dock (stacked glass cards that spread on hover). */
export const useCardDock = (ref: RefObject<HTMLElement | null>, options?: CardDockOptions, deps?: DependencyList) =>
  useRecipe(ref, createCardDock, options, deps);
