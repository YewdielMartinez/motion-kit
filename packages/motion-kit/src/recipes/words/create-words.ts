import { gsap, ELASTIC, ScrollTrigger, SplitText, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * spencergabor.com headlines: every word (or letter) grows from its baseline,
 * scaleY 0 → 1 and 25 % up → 0, elastic, 100 ms apart (60 ms for letters).
 */

export interface WordsOptions {
  by?: 'words' | 'chars';
  /** 'scroll' plays when the element enters the viewport; 'load' plays now; 'manual' waits for reveal(). */
  trigger?: 'scroll' | 'load' | 'manual';
  /** ScrollTrigger start for trigger 'scroll'. */
  start?: string;
  duration?: number;
  stagger?: number;
  delay?: number;
}

export interface WordsInstance extends Instance {
  /** Play the entrance (splits first if needed). */
  reveal(delay?: number): void;
  /** Change the text (e.g. language switch) and replay the entrance. */
  replace(mutate: () => void): void;
}

const HIDDEN = { scaleY: 0, yPercent: 25 };

export function createWords(el: HTMLElement | null, options: WordsOptions = {}): WordsInstance {
  if (!el) {
    warnOnce('words: missing element');
    return inert({ reveal() {}, replace(mutate: () => void) { mutate(); } });
  }
  const letters = options.by === 'chars';
  const o = {
    trigger: 'scroll' as const,
    start: 'top 88%',
    duration: 0.8,
    stagger: letters ? 0.06 : 0.1,
    delay: 0,
    ...options,
  };

  registerMotion();
  let split: SplitText | null = null;
  let scroll: ScrollTrigger | null = null;
  let destroyed = false;

  const units = () => (split ? ((letters ? split.chars : split.words) as HTMLElement[]) : []);
  // SplitText needs rendered text: a closed <dialog> or display:none parent loses word spaces.
  const rendered = () => el.getClientRects().length > 0;

  const prepare = () => {
    split = SplitText.create(el, {
      type: letters ? 'chars' : 'words',
      charsClass: 'mk-w',
      wordsClass: 'mk-w',
      // Headings get an aria-label; inline elements stay readable as they are.
      aria: /^H[1-6]$/.test(el.tagName) ? 'auto' : 'none',
      smartWrap: letters,
    });
    const list = units();
    if (list.length) gsap.set(list, { transformOrigin: '50% 100%', ...HIDDEN });
  };

  const release = () => {
    if (!split) return;
    gsap.killTweensOf(units());
    split.revert();
    split = null;
  };

  function reveal(delay = o.delay) {
    if (destroyed) return;
    scroll?.kill();
    scroll = null;
    if (!entrances()) return;
    if (!split) prepare();
    const list = units();
    if (!list.length) return;
    gsap.killTweensOf(list);
    gsap.fromTo(list, HIDDEN, { scaleY: 1, yPercent: 0, duration: o.duration, ease: ELASTIC, stagger: o.stagger, delay });
  }

  function replace(mutate: () => void) {
    release();
    mutate();
    if (entrances() && rendered()) {
      prepare();
      reveal(0);
    }
  }

  if (entrances() && rendered()) prepare();
  el.dataset.mkReady = '';

  if (o.trigger === 'load') reveal(o.delay || 0.2);
  else if (o.trigger === 'scroll' && entrances()) {
    scroll = ScrollTrigger.create({ trigger: el, start: o.start, end: 'max', once: true, onEnter: () => reveal() });
  }

  return {
    reveal,
    replace,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      scroll?.kill();
      release();
      delete el.dataset.mkReady;
    },
  };
}
