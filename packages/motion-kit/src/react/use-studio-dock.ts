'use client';
import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createStudioDock, type StudioDockOptions } from '../components/studio-dock/engine';
export function useStudioDock(ref: RefObject<HTMLElement | null>, options: StudioDockOptions = {}, deps?: DependencyList) {
  const change = useLatest(options.onChange);
  return useRecipe(ref, createStudioDock, { ...options, onChange: state => change.current?.(state) }, deps);
}
