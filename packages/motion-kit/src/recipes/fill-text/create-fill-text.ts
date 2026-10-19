import { gsap, SplitText, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { trackScroll, type ScrollTrack } from '../../core/scroll-track';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * iyo.ai's fill-text: the letters start at 20 % and fill in one after another,
 * tied to the scroll, from when the text's top reaches 90 % of the screen until
 * its centre reaches 40 % (each letter 0.5 s of a linear timeline, 0.1 s apart).
 */

export interface FillTextOptions {
  /** Opacity the letters start at. */
  from?: number;
  /** ScrollTrigger-style positions, as in trackScroll. */
  start?: string;
  end?: string;
  /** Follow the scroll (default). Off: only seek() moves it. */
  scroll?: boolean;
}

export interface FillTextInstance extends Instance {
  /** Show the state at progress 0…1. */
  seek(progress: number): void;
  readonly progress: number;
}

export function createFillText(el: HTMLElement | null, options: FillTextOptions = {}): FillTextInstance {
  if (!el) {
    warnOnce('fill-text: missing element');
    return inert({ seek() {}, progress: 1 });
  }
  const t = TIMING.fillText;
  const { from = t.from, start = t.start, end = t.end, scroll = true } = options;
  registerMotion();
  // Not an entrance: the text stays readable, so only reduced motion stills it.
  if (reduced()) {
    el.dataset.mkReady = '';
    return {
      seek() {},
      progress: 1,
      destroy() {
        delete el.dataset.mkReady;
      },
    };
  }

  let timeline: gsap.core.Timeline | null = null;
  let progress = 0;
  const build = (chars: Element[]) => {
    timeline?.kill();
    timeline = gsap
      .timeline({ paused: true })
      .fromTo(chars, { opacity: from }, { opacity: 1, ease: 'none', duration: t.duration, stagger: t.stagger });
    timeline.progress(progress);
  };
  const split = SplitText.create(el, {
    type: 'words,chars',
    aria: 'auto',
    autoSplit: true,
    wordsClass: 'mk-fill-word',
    charsClass: 'mk-fill-char',
    // A new split (resize, fonts) keeps the place it was at.
    onSplit: (self: SplitText) => build(self.chars),
  });
  if (!timeline) build(split.chars);

  const render = (value: number) => {
    progress = value;
    timeline?.progress(value);
  };
  let track: ScrollTrack | null = scroll ? trackScroll(el, { start, end, onUpdate: render }) : null;
  if (!track) render(0);
  el.dataset.mkReady = '';

  return {
    seek(value: number) {
      if (track) track.set(value);
      else render(Math.min(1, Math.max(0, value)));
    },
    get progress() {
      return progress;
    },
    destroy() {
      track?.destroy();
      track = null;
      timeline?.kill();
      split.revert();
      delete el.dataset.mkReady;
    },
  };
}
