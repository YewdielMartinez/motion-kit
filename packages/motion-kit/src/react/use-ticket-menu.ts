'use client';

import type { DependencyList, RefObject } from 'react';
import { useLatest, useRecipe } from './use-recipe';
import { createTicketMenu, type TicketMenuOptions } from '../recipes/ticket-menu/create-ticket-menu';

export function useTicketMenu(ref: RefObject<HTMLElement | null>, options: TicketMenuOptions = {}, deps?: DependencyList) {
  const latest = useLatest(options);
  return useRecipe(ref, createTicketMenu, {
    ...options,
    onSelect: (value, item) => latest.current.onSelect?.(value, item),
    onOpen: () => latest.current.onOpen?.(),
    onClose: () => latest.current.onClose?.(),
  }, deps);
}
