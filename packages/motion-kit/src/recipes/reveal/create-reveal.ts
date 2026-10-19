import { entrances } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';
import { revealFrom, type RevealHandle, type RevealSpeed } from '../../motion/reveal';

/*
 * Stepbro's reveal on an element: a veil in its own colour opens like a wave
 * from the origin (an element, else the last pointer position, else the centre).
 */

export interface RevealRecipeOptions {
  speed?: RevealSpeed;
  /** CSS selector of the origin element (searched in the document). */
  origin?: string;
  delay?: number;
  trigger?: 'manual' | 'load';
}

export interface RevealInstance extends Instance {
  /** Play the wave, optionally from another origin. */
  play(origin?: Element | { x: number; y: number }): void;
}

export function createReveal(el: HTMLElement | null, options: RevealRecipeOptions = {}): RevealInstance {
  if (!el) {
    warnOnce('reveal: missing element');
    return inert({ play() {} });
  }
  const { speed = 'normal', delay = 0, trigger = 'manual' } = options;
  let handle: RevealHandle | null = null;

  const play = (origin?: Element | { x: number; y: number }) => {
    handle?.cancel();
    const from = origin ?? (options.origin ? document.querySelector(options.origin) : undefined);
    handle = revealFrom(el, { speed, delay, origin: from });
  };

  if (trigger === 'load' && entrances()) play();
  el.dataset.mkReady = '';

  return {
    play,
    destroy() {
      handle?.cancel();
      handle = null;
      delete el.dataset.mkReady;
    },
  };
}
