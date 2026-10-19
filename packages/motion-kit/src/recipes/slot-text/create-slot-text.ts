import { reduced } from '../../core/reduced';
import { inert, warnOnce, type Instance } from '../../core/types';
import { TIMING } from '../../core/timing';
import { splitGraphemes } from '../../core/split';

/*
 * Stepbro's SlotText (ported from Kayro): when the text changes, each letter
 * that differs rolls out and the new one rolls in (300 ms, a springy curve),
 * with a slight deterministic tilt (≤ 5°) and a 45 ms cascade; letter boxes ease
 * to their new width. Letters are grouped by word so lines only break between
 * words. Screen readers get a plain copy; the rolling letters are aria-hidden.
 */

export interface SlotTextOptions {
  direction?: 'down' | 'up';
  /** ms per letter */
  duration?: number;
  /** ms between letters */
  stagger?: number;
  /** ms between the old letter leaving and the new one entering */
  exitOffset?: number;
  /** ms the letters take to fade */
  colorFade?: number;
  maxTilt?: number;
  /** Initial text. Default: the element's text. Pass it when a framework owns the element (it must render no children). */
  text?: string;
  /** Add a visually hidden plain copy for screen readers (default). Turn off when you render your own. */
  accessibleCopy?: boolean;
}

export interface SlotTextInstance extends Instance {
  set(text: string): void;
  readonly text: string;
}

const EASING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const RESIZE_EASING = 'cubic-bezier(0.2, 0, 0, 1)';
const BOUNCE = 0.6;
const VARIATION = { index: 12.9898, channel: 78.233, seed: 43758.5453, duration: 1, stagger: 2, tilt: 3 };
const GLYPH = { tailDuration: 0.75, durationStrength: 0.45, tailStaggerStart: 0.5, tailStaggerStep: 0.25, staggerStrength: 0.25 };
const WIDTH = { tailCollapseDelay: 0.55, tailCollapseDuration: 0.6, newSlotExpansion: 0.45, minimumChange: 0.5 };
const COMPLETION_BUFFER = 80;
const NBSP = ' ';

const glyph = (letter: string) => (letter === ' ' ? NBSP : letter);
const letters = (text: string) => splitGraphemes(text, Number.MAX_SAFE_INTEGER);

/** A stable pseudo-random value in [-1, 1] for a letter and a channel. */
const noise = (index: number, channel: number) => {
  const value = Math.sin((index + 1) * VARIATION.index + channel * VARIATION.channel) * VARIATION.seed;
  return (value - Math.floor(value)) * 2 - 1;
};

const face = (letter: string) => {
  const element = document.createElement('span');
  element.className = 'mk-slot__face';
  element.textContent = glyph(letter);
  return element;
};

const slot = (letter: string) => {
  const element = document.createElement('span');
  element.className = 'mk-slot__char';
  element.dataset.char = letter;
  const sizer = document.createElement('span');
  sizer.className = 'mk-slot__sizer';
  sizer.textContent = glyph(letter);
  element.append(sizer, face(letter));
  return element;
};

/** Letters grouped by word; a space is the last slot of the word before it. */
function build(target: HTMLElement, text: string) {
  const nodes: HTMLElement[] = [];
  let word: HTMLElement | null = null;
  for (const letter of letters(text)) {
    if (letter === ' ') {
      if (word) word.append(slot(letter));
      else nodes.push(slot(letter));
      word = null;
      continue;
    }
    if (!word) {
      word = document.createElement('span');
      word.className = 'mk-slot__word';
      nodes.push(word);
    }
    word.append(slot(letter));
  }
  target.replaceChildren(...nodes);
}

export function createSlotText(el: HTMLElement | null, options: SlotTextOptions = {}): SlotTextInstance {
  if (!el) {
    warnOnce('slot-text: missing element');
    return inert({ set() {}, text: '' });
  }
  const {
    direction = 'down',
    duration: baseDuration = TIMING.slot.durationMs,
    stagger = TIMING.slot.staggerMs,
    exitOffset = TIMING.slot.exitOffsetMs,
    colorFade = TIMING.slot.colorFadeMs,
    maxTilt = TIMING.slot.maxTilt,
  } = options;
  const original = [...el.childNodes];
  const originalText = el.textContent ?? '';
  let text = options.text ?? originalText;
  let timers: number[] = [];
  let destroyed = false;

  const copy = document.createElement('span');
  copy.className = 'mk-sr-only';
  copy.textContent = text;
  const track = document.createElement('span');
  track.className = 'mk-slot';
  track.setAttribute('aria-hidden', 'true');
  build(track, text);
  if (options.accessibleCopy === false) {
    track.removeAttribute('aria-hidden');
    el.replaceChildren(track);
  } else el.replaceChildren(copy, track);
  el.dataset.mkReady = '';

  const stop = () => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
  };

  const roll = (next: string) => {
    const interrupted = timers.length > 0;
    stop();
    if (interrupted) build(track, text);
    let slots = [...track.querySelectorAll<HTMLElement>('.mk-slot__char')];
    if (!slots.length || reduced()) {
      build(track, next);
      return;
    }
    const current = slots.map((entry) => entry.dataset.char ?? '');
    const target = letters(next);
    for (let index = slots.length; index < Math.max(current.length, target.length); index += 1) {
      const extra = slot('');
      track.append(extra);
      slots = [...slots, extra];
    }
    const firstFilled = slots.find((entry) => (entry.dataset.char ?? '') !== '') ?? slots[0];
    const height = Math.ceil(firstFilled?.getBoundingClientRect().height ?? 0) || 18;
    const changes = slots
      .map((entry, index) => ({
        index,
        slot: entry,
        sizer: entry.querySelector<HTMLElement>('.mk-slot__sizer'),
        previous: entry.querySelector<HTMLElement>('.mk-slot__face'),
        from: current[index] ?? '',
        to: target[index] ?? '',
        width: entry.getBoundingClientRect().width,
      }))
      .filter(({ from, to }) => from !== to);
    if (!changes.length) {
      build(track, next);
      return;
    }
    for (const change of changes) if (change.sizer) change.sizer.textContent = glyph(change.to);
    const measured = changes.map((change) => {
      const width = change.sizer?.getBoundingClientRect().width ?? change.width;
      return { ...change, targetWidth: width, resize: Math.abs(width - change.width) > WIDTH.minimumChange };
    });

    const later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms));
    const enterFrom = direction === 'down' ? -height : height;
    const exitTo = -enterFrom;
    let completion = 0;
    const planned = measured.map((change) => {
      const tail = change.to === '';
      const vary = (strength: number, channel: number) => 1 + BOUNCE * strength * noise(change.index, channel);
      const duration = Math.round(baseDuration * (tail ? GLYPH.tailDuration : 1) * vary(GLYPH.durationStrength, VARIATION.duration));
      const order = tail ? target.length * GLYPH.tailStaggerStart + (change.index - target.length) * GLYPH.tailStaggerStep : change.index;
      const delay = Math.round(order * stagger * vary(GLYPH.staggerStrength, VARIATION.stagger));
      const tilt = Number((BOUNCE * maxTilt * noise(change.index, VARIATION.tilt)).toFixed(2));
      const minimum = (factor: number) => Math.max(TIMING.slot.minResizeMs, Math.round(duration * factor));
      const widthTiming =
        change.to === ''
          ? { delay: delay + Math.round(duration * WIDTH.tailCollapseDelay), duration: minimum(WIDTH.tailCollapseDuration) }
          : change.from === ''
            ? { delay, duration: minimum(WIDTH.newSlotExpansion) }
            : { delay, duration };
      if (change.resize) change.slot.style.width = `${change.width}px`;
      if (change.from === '' || change.to === '') change.slot.classList.add('is-resizing');
      const incoming = face(change.to);
      incoming.style.transform = `translateY(${enterFrom}px) rotate(${tilt}deg)`;
      incoming.style.opacity = '0';
      change.slot.append(incoming);
      completion = Math.max(completion, change.resize ? widthTiming.delay + widthTiming.duration : 0, delay + exitOffset + duration);
      return { change, duration, delay, tilt, widthTiming, incoming };
    });
    void track.offsetWidth;
    for (const { change, duration, delay, tilt, widthTiming, incoming } of planned) {
      const transition = `transform ${duration}ms ${EASING}, opacity ${colorFade}ms linear`;
      if (change.resize) {
        later(() => {
          change.slot.style.transition = `width ${widthTiming.duration}ms ${RESIZE_EASING}`;
          change.slot.style.width = `${change.targetWidth}px`;
        }, widthTiming.delay);
      }
      if (change.previous) {
        const previous = change.previous;
        later(() => {
          previous.style.transition = transition;
          previous.style.transform = `translateY(${exitTo}px) rotate(${-tilt}deg)`;
          previous.style.opacity = '0';
        }, delay);
      }
      later(() => {
        incoming.style.transition = transition;
        incoming.style.transform = 'translateY(0) rotate(0deg)';
        incoming.style.opacity = '1';
      }, delay + exitOffset);
    }
    later(() => {
      timers = [];
      build(track, next);
    }, completion + COMPLETION_BUFFER);
  };

  return {
    set(next: string) {
      if (destroyed || next === text) return;
      roll(next);
      text = next;
      copy.textContent = next;
    },
    get text() {
      return text;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      if (text === originalText) el.replaceChildren(...original);
      else el.textContent = text;
      delete el.dataset.mkReady;
    },
  };
}
