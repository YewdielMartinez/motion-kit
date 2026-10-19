import { gsap, SplitText, registerMotion } from '../../core/gsap';
import { entrances } from '../../core/reduced';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';
import { shows, thresholds } from '../../core/visible';

/*
 * Siena's slot title: every letter is a little reel — its face and a copy
 * under it scroll up one height per turn, 8–14 turns picked at random, in a
 * paused timeline. play() pushes all those timelines from 0 to 1 in 2 s
 * (expo.out, 40 ms apart in random order), so the letters spin fast and settle
 * one by one on the same letter. Optionally it plays again every 6 s while
 * visible and the page is not scrolling (it waits 1 s of calm).
 */

export interface TextRollOptions {
  duration?: number;
  stagger?: number;
  /** [min, max] repeats of each letter's turn (Siena: 8–14). */
  turns?: readonly [number, number];
  /** 'load' (default) after `delay`; 'scroll' when it shows; 'hover'; 'manual'. */
  trigger?: 'load' | 'scroll' | 'hover' | 'manual';
  delay?: number;
  /** Replay every n ms while visible and not scrolling (Siena: 6000). 0: off. */
  interval?: number;
}

export interface TextRollInstance extends Instance {
  play(): void;
  readonly timelines: gsap.core.Timeline[];
}

export function createTextRoll(el: HTMLElement | null, options: TextRollOptions = {}): TextRollInstance {
  if (!el) {
    warnOnce('text-roll: missing element');
    return inert({ play() {}, timelines: [] });
  }
  const t = TIMING.textRoll;
  const { duration = t.duration, stagger = t.stagger, turns = t.turns, trigger = 'load', delay = 0, interval = 0 } = options;
  if (!entrances()) {
    el.dataset.mkReady = '';
    return {
      play() {},
      timelines: [],
      destroy() {
        delete el.dataset.mkReady;
      },
    };
  }
  registerMotion();
  const split = SplitText.create(el, { type: 'words,chars', wordsClass: 'mk-roll-word', charsClass: 'mk-roll-char', aria: 'auto' });
  const timelines = (split.chars as HTMLElement[]).map((char) => {
    const letter = char.textContent ?? '';
    const face = document.createElement('span');
    face.className = 'mk-roll-face';
    face.textContent = letter;
    const copy = face.cloneNode(true);
    char.replaceChildren(face, copy);
    const timeline = gsap.timeline({ paused: true });
    timeline.to([face, copy], { yPercent: '-=100', repeat: gsap.utils.random(turns[0], turns[1], 1), ease: 'none', duration: 1 });
    return timeline;
  });

  let envelope: gsap.core.Tween | null = null;
  const play = () => {
    envelope?.kill();
    envelope = gsap.to(timelines, {
      progress: 1,
      duration,
      ease: 'expo.out',
      stagger: { each: stagger, ease: 'none', from: 'random' },
      onComplete: () => {
        gsap.set(timelines, { progress: 0 });
      },
    });
  };

  const cleanups: Array<() => void> = [];
  let visible = true;
  let scrolling = false;
  if (interval > 0 || trigger === 'scroll') {
    if (typeof IntersectionObserver === 'function') {
      visible = false;
      let played = false;
      const observer = new IntersectionObserver(
        ([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          if (entry && shows(entry, 0.5) && trigger === 'scroll' && !played) {
            played = true;
            play();
          }
        },
        { threshold: thresholds(0.5) },
      );
      observer.observe(el);
      cleanups.push(() => observer.disconnect());
    }
  }
  if (interval > 0) {
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      scrolling = true;
      clearTimeout(quiet);
      quiet = setTimeout(() => (scrolling = false), t.quietMs);
    };
    addEventListener('scroll', onScroll, { passive: true });
    const timer = setInterval(() => {
      if (visible && !scrolling) play();
    }, interval);
    cleanups.push(() => {
      removeEventListener('scroll', onScroll);
      clearInterval(timer);
      clearTimeout(quiet);
    });
  }
  if (trigger === 'hover') {
    el.addEventListener('pointerenter', play);
    cleanups.push(() => el.removeEventListener('pointerenter', play));
  }
  if (trigger === 'load') {
    const call = gsap.delayedCall(delay, play);
    cleanups.push(() => call.kill());
  }
  el.dataset.mkReady = '';

  return {
    play,
    timelines,
    destroy() {
      for (const cleanup of cleanups.splice(0)) cleanup();
      envelope?.kill();
      timelines.forEach((timeline) => timeline.kill());
      split.revert();
      delete el.dataset.mkReady;
    },
  };
}
