'use client';

import type { DependencyList, RefObject } from 'react';
import { useRecipe } from './use-recipe';
import { createSpringCards, type SpringCardsOptions } from '../recipes/spring-cards/create-spring-cards';

export const useSpringCards = (ref: RefObject<HTMLElement | null>, options?: SpringCardsOptions, deps?: DependencyList) =>
  useRecipe(ref, createSpringCards, options, deps);
