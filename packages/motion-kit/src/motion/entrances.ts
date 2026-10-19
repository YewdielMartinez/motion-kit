import { TIMING } from '../core/timing';
import { flowIn } from './flow';

/*
 * Named entrances from Stepbro (money/replication-catalog.json): the same
 * flowIn with each surface's own scale, blur and rhythm.
 */

/** Navigation menu options: grow from 90 % out of 4 px blur, last first, after 0.1 s. */
export const flowInMenu = (targets: gsap.TweenTarget) =>
  flowIn(targets, { style: 2, startScale: 0.9, blur: 4, reverse: true, autoAlpha: false, ...TIMING.menu });

/** Theme picker swatches: pop in from half size, 10 ms apart. */
export const flowInPalette = (targets: gsap.TweenTarget) =>
  flowIn(targets, { style: 2, startScale: 0.5, blur: 4, autoAlpha: false, ...TIMING.palette });

/** Form cards (`[data-flow-item]`): grow from 90 % out of 8 px blur. */
export const flowInForm = (targets: gsap.TweenTarget) =>
  flowIn(targets, { style: 2, startScale: 0.9, blur: 8, ...TIMING.form });

/** Landing pieces: grow from 85 % out of 24 px blur, after 0.15 s. */
export const flowInLanding = (targets: gsap.TweenTarget) =>
  flowIn(targets, { style: 2, startScale: 0.85, blur: 24, ...TIMING.landing });

/** Long-form content (`[data-flow]`, markdown blocks): style 2, 0.6 s, 60 ms apart. */
export const flowInContent = (root: Element) =>
  flowIn(root, { style: 2, target: '[data-flow], .markdown-content > *', ...TIMING.content });
