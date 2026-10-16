// Core
export { registerMotion, gsap, ScrollTrigger, SplitText, ELASTIC, EASE } from './core/gsap';
export { reduced, entrances, MK_HEAD_SCRIPT } from './core/reduced';
export { subscribe, whileVisible, type Tick } from './core/loop';
export { createSpring, type Spring, type Vec } from './core/spring';
export { clamp, lerp, damp, wrap, mapRange } from './core/math';
export { bindPointer, pointer, takeMovement } from './core/pointer';
export { createScope, type Scope } from './core/scope';
export type { Instance, Cleanup } from './core/types';

// Recipes
export { createSpringCards, type SpringCardsOptions, type SpringCardsInstance } from './recipes/spring-cards/create-spring-cards';
export { createCurvedCarousel, type CurvedCarouselOptions, type CurvedCarouselInstance } from './recipes/curved-carousel/create-curved-carousel';
export { createPile, pileLayers, pileStyle, type PileOptions, type PileInstance, type PileLayer } from './recipes/pile/create-pile';
export { createWords, type WordsOptions, type WordsInstance } from './recipes/words/create-words';
export { createFlow, flowIn, type FlowOptions, type FlowInstance } from './recipes/flow/create-flow';
export { createPop, type PopOptions, type PopInstance } from './recipes/pop/create-pop';
export { createFitText, type FitTextOptions, type FitTextInstance } from './recipes/fit-text/create-fit-text';
export { createStretchFooter, type StretchFooterOptions, type StretchFooterInstance } from './recipes/stretch-footer/create-stretch-footer';
export { createRadialMenu, type RadialMenuOptions, type RadialMenuInstance } from './recipes/radial-menu/create-radial-menu';
