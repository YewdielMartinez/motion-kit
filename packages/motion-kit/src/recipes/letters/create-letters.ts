import { gsap, EASE, SplitText, registerMotion } from '../../core/gsap';
import { motionSpring } from '../../core/physics-spring';
import { entrances } from '../../core/reduced';
import { clearStyles } from '../../core/styles';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Dousan's hero words. 'scale': on hover every letter springs up (scale 1.3,
 * y −5 px, Motion 300/10), 30 ms after the previous one, and back on leave.
 * 'blink': every letter flashes a pastel and returns (0.6 s, ease-in-out) with
 * Dousan's scattered delays, twice; it plays 0.6 s after start and on hover.
 */

export interface LettersOptions {
  effect?: 'scale' | 'blink';
  /** Blink colours (default Dousan's pastels). */
  colors?: string[];
  /** Blink once 0.6 s after start (default true). */
  autoplay?: boolean;
}

export interface LettersInstance extends Instance {
  /** Blink now (the scale effect follows the pointer). */
  play(): void;
}

const PASTELS = ['#FFD6FF', '#E7C6FF', '#C8B6FF', '#B8C0FF', '#BBD0FF'];
const ORDER = [0, 2, 1, 4, 3, 0, 2, 1, 4];

export function createLetters(el: HTMLElement | null, options: LettersOptions = {}): LettersInstance {
  if (!el) {
    warnOnce('letters: missing element');
    return inert({ play() {} });
  }
  const t = TIMING.letters;
  const { effect = 'scale', colors = PASTELS, autoplay = true } = options;
  if (!entrances()) {
    el.dataset.mkReady = '';
    return {
      play() {},
      destroy() {
        delete el.dataset.mkReady;
      },
    };
  }
  registerMotion();
  const split = SplitText.create(el, { type: 'words,chars', wordsClass: 'mk-letters-word', charsClass: 'mk-letter', aria: 'auto' });
  const chars = split.chars as HTMLElement[];
  const cleanups: Array<() => void> = [];
  const spring = motionSpring(...TIMING.springs.letters);

  const lift = (up: boolean) => {
    chars.forEach((char, index) =>
      gsap.to(char, {
        scale: up ? t.scale : 1,
        y: up ? t.y : 0,
        duration: spring.duration,
        ease: spring.ease,
        delay: index * t.step,
        overwrite: true,
      }),
    );
  };

  const blink = () => {
    chars.forEach((char, index) => {
      gsap.killTweensOf(char, 'color');
      clearStyles([char], ['color']);
      const own = getComputedStyle(char).color;
      const pastel = colors[ORDER[index % ORDER.length]! % colors.length]!;
      gsap.to(char, {
        keyframes: [
          { color: pastel, duration: t.blink / 2, ease: EASE.inOut },
          { color: own, duration: t.blink / 2, ease: EASE.inOut },
        ],
        delay: t.blinkDelays[index % t.blinkDelays.length],
        repeat: 1,
        repeatDelay: t.blinkRepeatDelay,
        onComplete: () => clearStyles([char], ['color']),
      });
    });
  };

  if (effect === 'scale') {
    const enter = () => lift(true);
    const leave = () => lift(false);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    cleanups.push(() => {
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
    });
  } else {
    el.addEventListener('pointerenter', blink);
    cleanups.push(() => el.removeEventListener('pointerenter', blink));
    if (autoplay) {
      const call = gsap.delayedCall(t.blinkStart, blink);
      cleanups.push(() => call.kill());
    }
  }
  el.dataset.mkReady = '';

  return {
    play: effect === 'blink' ? blink : () => lift(true),
    destroy() {
      for (const cleanup of cleanups.splice(0)) cleanup();
      gsap.killTweensOf(chars);
      split.revert();
      delete el.dataset.mkReady;
    },
  };
}
