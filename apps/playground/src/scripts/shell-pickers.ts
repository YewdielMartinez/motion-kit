import { defineElements } from '@yewdiel21/motion-kit/elements';

/** The pickers a few pages use (design, guide, releases, the Personalizar panel); loaded only where they appear. */
export const definePickers = () => defineElements(['mk-wheel-picker', 'mk-theme-picker']);
