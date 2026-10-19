import { gsap, SplitText, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { TIMING } from '../../core/timing';
import { shows, thresholds } from '../../core/visible';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * OFFFICE's masked type (and Siena's case titles): the text is split into lines,
 * words or letters, each inside its own clip, and rises from below it
 * (yPercent 100 → 0, 1.2 s expo.out, 0.1 s delay, 20 ms apart) once 80 % of it
 * is on screen. It hides again when it leaves the screen (unless `once`), so it
 * plays every time it comes back. SplitText re-splits on resize and font load.
 */

export interface MaskTextOptions {
  by?: 'lines' | 'words' | 'chars';
  /** Start offset in % of each piece (Siena's case titles: 120). */
  y?: number;
  duration?: number;
  ease?: string;
  delay?: number;
  stagger?: number;
  /** 'scroll' (default) plays when 80 % is visible; 'load' now; 'manual' waits for play(). */
  trigger?: 'scroll' | 'load' | 'manual';
  /** Play once and stay (OFFFICE's data-a-mod). */
  once?: boolean;
}

export interface MaskTextInstance extends Instance {
  play(): void;
  /** OFFFICE's exit: back down into the clips, 2 ms apart. */
  hide(): void;
  readonly split: SplitText | null;
}

const CLASSES = { lines: 'mk-mask-line', words: 'mk-mask-word', chars: 'mk-mask-char' };
const TYPES = { lines: 'lines', words: 'words', chars: 'words,chars' };

export function createMaskText(el: HTMLElement | null, options: MaskTextOptions = {}): MaskTextInstance {
  if (!el) {
    warnOnce('mask-text: missing element');
    return inert({ play() {}, hide() {}, split: null });
  }
  const t = TIMING.maskText;
  const {
    by = 'lines',
    y = t.y,
    duration = t.duration,
    ease = 'expo.out',
    delay = t.delay,
    stagger = t.stagger,
    trigger = 'scroll',
    once = false,
  } = options;
  if (!entrances()) {
    el.dataset.mkReady = '';
    return {
      play() {},
      hide() {},
      split: null,
      destroy() {
        delete el.dataset.mkReady;
      },
    };
  }
  registerMotion();
  let shown = false;
  let tween: gsap.core.Tween | null = null;
  let observer: IntersectionObserver | null = null;

  const split = SplitText.create(el, {
    type: TYPES[by],
    mask: by,
    autoSplit: true,
    aria: 'auto',
    linesClass: CLASSES.lines,
    wordsClass: CLASSES.words,
    charsClass: CLASSES.chars,
    // A new split (resize, fonts) keeps the state the text was in.
    onSplit: (self: SplitText) => {
      tween?.kill();
      gsap.set(self[by], { yPercent: shown ? 0 : y });
    },
  });
  const pieces = () => split[by] as HTMLElement[];
  gsap.set(pieces(), { yPercent: y });

  const play = () => {
    shown = true;
    tween?.kill();
    tween = gsap.to(pieces(), { yPercent: 0, duration, ease, delay, stagger: { each: stagger, from: 'start' }, overwrite: true });
  };
  const hide = () => {
    shown = false;
    tween?.kill();
    tween = gsap.to(pieces(), { yPercent: y, duration, ease, stagger: { each: t.exitStagger }, overwrite: true });
  };
  const reset = () => {
    shown = false;
    tween?.kill();
    gsap.set(pieces(), { yPercent: y });
  };

  if (trigger === 'load') play();
  else if (trigger === 'scroll' && typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // 80 % visible — or, for text taller than the screen, 80 % of the screen.
          if (shows(entry, t.threshold)) {
            if (!shown) play();
            if (once) observer?.disconnect();
          } else if (!entry.isIntersecting && shown && !once) reset();
        }
      },
      { threshold: thresholds(t.threshold), rootMargin: '10px' },
    );
    observer.observe(el);
  }
  el.dataset.mkReady = '';

  return {
    play,
    hide,
    split,
    destroy() {
      observer?.disconnect();
      tween?.kill();
      gsap.killTweensOf(pieces());
      split.revert();
      delete el.dataset.mkReady;
    },
  };
}
