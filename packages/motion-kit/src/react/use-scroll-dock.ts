'use client';
import type { RefObject, DependencyList } from 'react';
import { useRecipe } from './use-recipe';
import { createScrollDock, type ScrollDockOptions } from '../recipes/scroll-dock/create-scroll-dock';
export const useScrollDock = (ref: RefObject<HTMLElement | null>, options?: ScrollDockOptions, deps?: DependencyList) => useRecipe(ref, createScrollDock, options, deps);
