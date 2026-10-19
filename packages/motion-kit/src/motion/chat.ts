import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';
import { splitWords } from '../core/split';

/*
 * Stepbro's chat (PrettyChat): new bubbles grow from their speaker's side
 * (scale .5, 24 px blur, 0.7 s, 60 ms apart) while their words rise into place
 * (16 px, 6 px blur, 0.25 s, 50 ms apart, back.out). Words are split only for
 * the animation; tables and code stay whole; if splitting would reflow the text
 * by more than half a line, the text block moves as one.
 */

export interface EnterMessagesOptions {
  /** Text inside each bubble whose words rise. */
  textSelector?: string;
}

const isUser = (bubble: HTMLElement) => bubble.dataset.mkRole === 'user' || bubble.classList.contains('user');

export function enterMessages(bubbles: HTMLElement[], { textSelector = '[data-mk-text], .message-text' }: EnterMessagesOptions = {}) {
  if (!bubbles.length || reduced()) return null;
  registerMotion();
  const reverts: Array<() => void> = [];
  const cleanup = () => {
    for (const revert of reverts.splice(0)) revert();
  };
  const timeline = gsap.timeline({ onComplete: cleanup, onInterrupt: cleanup });
  bubbles.forEach((bubble, index) => {
    gsap.set(bubble, { transformOrigin: isUser(bubble) ? '100% 50%' : '0% 50%' });
    timeline.fromTo(
      bubble,
      { scale: 0.5, autoAlpha: 0, filter: 'blur(24px)' },
      { scale: 1, autoAlpha: 1, filter: 'blur(0px)', duration: TIMING.bubble, ease: EASE.signature, clearProps: 'transform,opacity,visibility,filter' },
      index * TIMING.bubbleStagger,
    );
    const text = bubble.querySelector<HTMLElement>(textSelector);
    if (!text) return;
    const before = text.offsetHeight;
    const split = splitWords(text);
    const lineHeight = parseFloat(getComputedStyle(text).lineHeight) || 0;
    let targets: HTMLElement[] = split.parts;
    if (!split.parts.length || text.offsetHeight - before > lineHeight / 2) {
      split.revert();
      targets = [text];
    } else reverts.push(() => split.revert());
    timeline.fromTo(
      targets,
      { y: 16, autoAlpha: 0, filter: 'blur(6px)' },
      {
        y: 0,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: TIMING.word,
        ease: 'back.out(1)',
        stagger: TIMING.wordStagger,
        clearProps: 'transform,opacity,visibility,filter',
      },
      index * TIMING.bubbleStagger,
    );
  });
  return timeline;
}

/** A message box grows or shrinks to its text (0.18 s, power2.out), from `min` px. */
export function fitComposer(field: HTMLTextAreaElement, min = 64) {
  const from = field.offsetHeight;
  field.style.height = 'auto';
  const to = Math.max(min, field.scrollHeight);
  field.style.height = `${from}px`;
  if (from === to || reduced()) {
    field.style.height = `${to}px`;
    return null;
  }
  registerMotion();
  return gsap.to(field, { height: to, duration: TIMING.composer, ease: 'power2.out', overwrite: 'auto' });
}

/** Scroll a conversation to its newest message (0.35 s, Stepbro's chat scroll curve). */
export function scrollToLatest(scroller: HTMLElement) {
  const top = scroller.scrollHeight - scroller.clientHeight;
  if (reduced()) {
    scroller.scrollTop = top;
    return null;
  }
  registerMotion();
  const state = { top: scroller.scrollTop };
  return gsap.to(state, {
    top,
    duration: TIMING.chatScroll,
    ease: EASE.chatScroll,
    overwrite: 'auto',
    onUpdate: () => {
      scroller.scrollTop = state.top;
    },
  });
}
