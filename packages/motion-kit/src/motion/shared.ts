import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';
import { transparentColor } from './surface';

/*
 * Shared elements: `data-mk-shared="id"` pieces of an opener fly to the piece
 * with the same id inside the surface it opens, and back when it closes.
 * They travel as inert copies in the top layer; the real text is the one
 * assistive tech reads and it shows again where the copies land.
 *
 *   (none)                     the whole text flies as one block
 *   data-mk-shared-split       words | chars | auto: every piece flies from its own place to its own place
 *   data-mk-shared-fade        the opener's piece and the surface's cross-fade while they travel
 *
 * Pieces are measured with ranges over the real text nodes, so nothing in the page changes.
 */

const SHARED = 'data-mk-shared';
const SHARED_HIDDEN = 'data-mk-shared-hidden';
const SPLIT = 'data-mk-shared-split';
const FADE = 'data-mk-shared-fade';

/** How a shared piece travels (a dialog's default for the pieces that do not say). */
export type SharedSplit = 'none' | 'words' | 'chars' | 'auto' | 'fade';

export interface SharedOptions {
  /** Default mode for pieces without `data-mk-shared-split` / `data-mk-shared-fade` (default 'none'). */
  split?: SharedSplit;
  /** Seconds between pieces (default .02 per word, .008 per character). */
  stagger?: number;
  /** true: no piece travels (they stay in place on both sides); the cheapest open and close for large surfaces. */
  off?: boolean;
}

const MODES: readonly string[] = ['none', 'words', 'chars', 'auto', 'fade'];
/** `auto` splits by character up to this many characters, by word beyond. */
const AUTO_CHARS = 24;
const STAGGER = { words: 0.02, chars: 0.008 } as const;
/** Staggered pieces keep at least this share of the duration; the stagger shrinks to fit. */
const PIECE_SHARE = 0.6;
/** Reduced motion: the surface's piece only fades in. */
const REDUCED_FADE = 0.2;
/** A cross-fade lasts this share of a piece's flight; the arriving copy starts a little later. */
const CROSS_SHARE = 0.6;
const CROSS_DELAY = 0.3;

const asMode = (value: string | null | undefined): SharedSplit | null => {
  const mode = value?.trim().toLowerCase();
  return mode && MODES.includes(mode) ? (mode as SharedSplit) : null;
};

/** Properties that make a copy look like the opener wherever it is placed. */
export const LOOK = [
  'display',
  'alignItems',
  'justifyContent',
  'gap',
  'padding',
  'borderRadius',
  'borderWidth',
  'borderStyle',
  'borderColor',
  'backgroundColor',
  'color',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'whiteSpace',
] as const;

/** What a cross-fading copy takes from every element it contains (a copy outside the dialog loses inherited rules). */
const INNER = [
  'display',
  'alignItems',
  'justifyContent',
  'gap',
  'flexDirection',
  'color',
  'fill',
  'stroke',
  'strokeWidth',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textTransform',
  'fontVariationSettings',
  'fontFeatureSettings',
] as const;

const escape = (value: string) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/"/g, '\\"'));
const px = (value: string) => parseFloat(value) || 0;

function sharedPairs(origin: HTMLElement, surface: HTMLElement) {
  return [origin, ...origin.querySelectorAll<HTMLElement>(`[${SHARED}]`)]
    .filter((source) => source.hasAttribute(SHARED))
    .map((source) => ({
      source,
      target: surface.querySelector<HTMLElement>(`[${SHARED}="${escape(source.getAttribute(SHARED) ?? '')}"]`),
    }))
    .filter((pair): pair is { source: HTMLElement; target: HTMLElement } => pair.target !== null);
}

/** Where an element's text sits: its box without padding and border. */
function textBox(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const left = box.left + px(style.borderLeftWidth) + px(style.paddingLeft);
  const right = box.right - px(style.borderRightWidth) - px(style.paddingRight);
  const top = box.top + px(style.borderTopWidth) + px(style.paddingTop);
  const bottom = box.bottom - px(style.borderBottomWidth) - px(style.paddingBottom);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top), style };
}

const isField = (element: HTMLElement) => element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

const textOf = (element: HTMLElement) =>
  isField(element) ? (element as HTMLInputElement).value || (element as HTMLInputElement).placeholder : (element.firstChild?.textContent ?? element.textContent ?? '');

// ───────────────────────── mode and defaults ─────────────────────────

/** The mode of a pair: fade wins, then the piece's own split (opener first), then the surface's default. */
function modeOf(source: HTMLElement, target: HTMLElement, fallback: SharedSplit): SharedSplit {
  if (isField(source) || isField(target)) return 'none';
  for (const element of [source, target]) {
    const fade = element.getAttribute(FADE);
    if (fade !== null && fade !== 'false') return 'fade';
  }
  for (const element of [source, target]) {
    const split = element.getAttribute(SPLIT);
    if (split !== null) return asMode(split || 'auto') ?? fallback;
  }
  return fallback;
}

/** `20ms`, `.02s` (a bare number is milliseconds). */
function seconds(value: string): number | undefined {
  const text = value.trim();
  const amount = parseFloat(text);
  if (!text || Number.isNaN(amount)) return undefined;
  return text.endsWith('ms') || !text.endsWith('s') ? amount / 1000 : amount;
}

/** Surface defaults: the options first, then `--mk-dialog-shared-split` / `--mk-dialog-shared-stagger` on the surface. */
export function sharedDefaults(surface: HTMLElement, options: SharedOptions = {}): Required<Pick<SharedOptions, 'split'>> & SharedOptions {
  const style = typeof getComputedStyle === 'function' ? getComputedStyle(surface) : null;
  const split = asMode(options.split) ?? asMode(style?.getPropertyValue('--mk-dialog-shared-split')) ?? 'none';
  const stagger =
    typeof options.stagger === 'number' && options.stagger >= 0 ? options.stagger : seconds(style?.getPropertyValue('--mk-dialog-shared-stagger') ?? '');
  return { split, stagger };
}

// ───────────────────────── measuring ─────────────────────────

/** The first text node with text, when it is all the element says. */
function textNodeOf(element: HTMLElement): Text | null {
  if (isField(element)) return null;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.nodeValue?.trim()) continue;
    return (element.textContent ?? '').trim() === node.nodeValue.trim() ? (node as Text) : null;
  }
  return null;
}

interface Token {
  text: string;
  start: number;
  end: number;
}

function tokensOf(text: string, unit: 'words' | 'chars'): Token[] {
  const tokens: Token[] = [];
  if (unit === 'words') {
    for (const match of text.matchAll(/\S+/g)) tokens.push({ text: match[0], start: match.index ?? 0, end: (match.index ?? 0) + match[0].length });
    return tokens;
  }
  let index = 0;
  for (const character of text) {
    if (/\S/.test(character)) tokens.push({ text: character, start: index, end: index + character.length });
    index += character.length;
  }
  return tokens;
}

/** Where a run of characters sits on screen (its first line box when it wraps). */
function rectAt(node: Text, start: number, end: number): { left: number; top: number; height: number } | null {
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);
  const lines = typeof range.getClientRects === 'function' ? range.getClientRects() : null;
  const rect = lines && lines.length ? lines[0] : typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
  return rect && rect.height ? rect : null;
}

// ───────────────────────── plans: what flies, from where to where ─────────────────────────

/** Where a piece rests: translation from the top-left of the viewport (pieces are placed at 0,0), scale and text look. */
interface Pose {
  x: number;
  y: number;
  scale: number;
  color?: string;
  weight?: number;
}

interface Piece {
  el: HTMLElement;
  source: Pose;
  target: Pose;
  /** Scale and place are measured from here. */
  origin: string;
  /** A cross-fading copy: it shows while it is nearer to this end. */
  rep?: 'source' | 'target';
}

const weightOf = (style: CSSStyleDeclaration) => parseFloat(style.fontWeight) || 400;

function textPiece(text: string, style: CSSStyleDeclaration, height: number): HTMLElement {
  const span = document.createElement('span');
  span.textContent = text;
  Object.assign(span.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    margin: '0',
    padding: '0',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fontStyle: style.fontStyle,
    lineHeight: `${height}px`,
    letterSpacing: style.letterSpacing,
    textTransform: style.textTransform,
  });
  return span;
}

/** The whole text as one block (the default). */
function planWhole(source: HTMLElement, target: HTMLElement): Piece[] | null {
  const text = textOf(source);
  if (!text.trim()) return null;
  const start = textBox(source);
  const end = textBox(target);
  const fromSize = parseFloat(start.style.fontSize) || 16;
  const scale = (parseFloat(end.style.fontSize) || fromSize) / fromSize;
  const height = start.height || fromSize * 1.2;
  return [
    {
      el: textPiece(text, start.style, height),
      origin: '0 0',
      source: { x: start.left, y: start.top, scale: 1, color: start.style.color, weight: weightOf(start.style) },
      target: { x: end.left, y: end.top + end.height / 2 - (height * scale) / 2, scale, color: end.style.color, weight: weightOf(end.style) },
    },
  ];
}

/** One piece per word or character, each from its place in the opener to its place in the surface. Null when they do not match. */
function planSplit(source: HTMLElement, target: HTMLElement, unit: 'words' | 'chars'): Piece[] | null {
  const from = textNodeOf(source);
  const to = textNodeOf(target);
  if (!from || !to) return null;
  const a = tokensOf(from.data, unit);
  const b = tokensOf(to.data, unit);
  if (!a.length || a.length !== b.length) return null;
  if (a.some((token, i) => token.text.toLowerCase() !== b[i].text.toLowerCase())) return null;
  const start = getComputedStyle(source);
  const end = getComputedStyle(target);
  const fromSize = parseFloat(start.fontSize) || 16;
  const scale = (parseFloat(end.fontSize) || fromSize) / fromSize;
  const pieces: Piece[] = [];
  for (let i = 0; i < a.length; i += 1) {
    const here = rectAt(from, a[i].start, a[i].end);
    const there = rectAt(to, b[i].start, b[i].end);
    if (!here || !there) return null;
    pieces.push({
      el: textPiece(a[i].text, start, here.height),
      origin: '0 0',
      source: { x: here.left, y: here.top, scale: 1, color: start.color, weight: weightOf(start) },
      target: { x: there.left, y: there.top + there.height / 2 - (here.height * scale) / 2, scale, color: end.color, weight: weightOf(end) },
    });
  }
  return pieces;
}

const boxed = (style: CSSStyleDeclaration) => !transparentColor(style.backgroundColor) || px(style.borderTopWidth) > 0;

/** An inert, styled-in-place copy of `element` (it will live outside the dialog, so it carries its own look). */
function copyOf(element: HTMLElement, box: { width: number; height: number }, withBox: boolean): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  const from = [element, ...element.querySelectorAll<HTMLElement>('*')];
  const to = [clone, ...clone.querySelectorAll<HTMLElement>('*')];
  to.forEach((copy, i) => {
    for (const name of ['id', 'name', 'for', 'role', 'tabindex', 'aria-label', 'aria-labelledby', 'aria-describedby', SHARED, SHARED_HIDDEN, SPLIT, FADE]) {
      copy.removeAttribute(name);
    }
    const style = getComputedStyle(from[i]);
    for (const property of INNER) copy.style[property] = style[property];
    if (i > 0 && style.display !== 'inline') {
      if (style.width.endsWith('px')) copy.style.width = style.width;
      if (style.height.endsWith('px')) copy.style.height = style.height;
    }
  });
  const look = getComputedStyle(element);
  if (withBox) for (const property of LOOK) clone.style[property] = look[property];
  Object.assign(clone.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: `${box.width}px`,
    height: `${box.height}px`,
    boxSizing: 'border-box',
    margin: '0',
    whiteSpace: 'nowrap',
    overflow: 'visible',
    pointerEvents: 'none',
    ...(withBox ? {} : { padding: '0', border: '0', background: 'transparent' }),
  });
  return clone;
}

/**
 * Cross-fade: a copy of the opener's piece grows or shrinks into the surface's place while it fades out,
 * and a copy of the surface's piece arrives from the opener's place while it fades in.
 */
function planFade(source: HTMLElement, target: HTMLElement, origin: HTMLElement): Piece[] | null {
  const start = getComputedStyle(source);
  const end = getComputedStyle(target);
  const withBox = source !== origin && (boxed(start) || boxed(end));
  const measure = (element: HTMLElement) => {
    if (!withBox) {
      const box = textBox(element);
      return { left: box.left, top: box.top, width: box.width, height: box.height };
    }
    const box = element.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  };
  const here = measure(source);
  const there = measure(target);
  if (!(here.width && here.height && there.width && there.height)) return null;
  const hasText = Boolean((source.textContent ?? '').trim()) && !withBox;
  const fromSize = parseFloat(start.fontSize) || 16;
  const scale = hasText ? (parseFloat(end.fontSize) || fromSize) / fromSize : there.height / here.height;
  const a = copyOf(source, here, withBox);
  const b = copyOf(target, there, withBox);
  const centre = (box: { top: number; height: number }) => box.top + box.height / 2;
  return [
    {
      el: a,
      origin: '0 50%',
      rep: 'source',
      source: { x: here.left, y: here.top, scale: 1 },
      target: { x: there.left, y: centre(there) - here.height / 2, scale },
    },
    {
      el: b,
      origin: '0 50%',
      rep: 'target',
      source: { x: here.left, y: centre(here) - there.height / 2, scale: 1 / scale },
      target: { x: there.left, y: there.top, scale: 1 },
    },
  ];
}

interface Plan {
  pieces: Piece[];
  stagger: number;
}

function planOf(source: HTMLElement, target: HTMLElement, origin: HTMLElement, mode: SharedSplit, stagger: number | undefined): Plan | null {
  if (mode === 'none') {
    const pieces = planWhole(source, target);
    return pieces && { pieces, stagger: 0 };
  }
  if (mode !== 'fade') {
    const unit = mode === 'auto' ? ((textOf(source).trim().length <= AUTO_CHARS ? 'chars' : 'words') as 'words' | 'chars') : mode;
    const pieces = planSplit(source, target, unit);
    if (pieces) return { pieces, stagger: stagger ?? STAGGER[unit] };
  }
  // Fade, or text that does not match piece by piece (other words, another count): the two cross-fade.
  const pieces = planFade(source, target, origin);
  return pieces && { pieces, stagger: 0 };
}

// ───────────────────────── flights ─────────────────────────

interface Flight {
  source: HTMLElement;
  /** The piece in the surface the copies fly to (the real one in a dialog, its copy in a closing ghost). */
  target: HTMLElement;
  container: HTMLElement;
  pieces: Piece[];
  stagger: number;
  heading: 'in' | 'out';
  timeline: gsap.core.Timeline | null;
}

/** The flight of each opener piece, so an opposite one picks up where the last one is. */
const flights = new WeakMap<HTMLElement, Flight>();

function place(flight: Flight, at: 'source' | 'target') {
  for (const piece of flight.pieces) {
    const pose = piece[at];
    gsap.set(piece.el, {
      x: pose.x,
      y: pose.y,
      scale: pose.scale,
      transformOrigin: piece.origin,
      ...(pose.color ? { color: pose.color } : {}),
      ...(pose.weight ? { fontWeight: pose.weight } : {}),
      ...(piece.rep ? { opacity: piece.rep === at ? 1 : 0 } : {}),
    });
  }
}

function drop(flight: Flight, { showSource }: { showSource: boolean }) {
  flight.timeline?.kill();
  flight.timeline = null;
  gsap.killTweensOf(flight.pieces.map((piece) => piece.el));
  flight.container.remove();
  gsap.set(flight.target, { clearProps: 'opacity' });
  flights.delete(flight.source);
  if (showSource) flight.source.removeAttribute(SHARED_HIDDEN);
}

/** Fly the copies to `heading`'s end, from wherever they are now. */
function fly(flight: Flight, heading: 'in' | 'out', duration: number) {
  flight.timeline?.kill();
  gsap.killTweensOf(flight.pieces.map((piece) => piece.el));
  flight.heading = heading;
  const count = flight.pieces.length;
  const gap = count > 1 ? Math.min(flight.stagger, (duration * (1 - PIECE_SHARE)) / (count - 1)) : 0;
  const each = duration - gap * (count - 1);
  const timeline = gsap.timeline({
    onComplete: () => {
      flight.container.remove();
      flights.delete(flight.source);
      if (heading === 'in') gsap.set(flight.target, { clearProps: 'opacity' });
      else flight.source.removeAttribute(SHARED_HIDDEN);
    },
  });
  flight.pieces.forEach((piece, i) => {
    const pose = heading === 'in' ? piece.target : piece.source;
    const vars: gsap.TweenVars = { x: pose.x, y: pose.y, scale: pose.scale, duration: each, ease: EASE.signature };
    if (pose.color) vars.color = pose.color;
    if (pose.weight) vars.fontWeight = pose.weight;
    timeline.to(piece.el, vars, i * gap);
    if (piece.rep) {
      const arriving = (heading === 'in') === (piece.rep === 'target');
      timeline.to(
        piece.el,
        { opacity: arriving ? 1 : 0, duration: each * CROSS_SHARE, ease: arriving ? 'power1.in' : 'power1.out' },
        arriving ? each * CROSS_DELAY : 0,
      );
    }
  });
  flight.timeline = timeline;
}

function begin(origin: HTMLElement, surface: HTMLElement, heading: 'in' | 'out', duration: number, options?: SharedOptions) {
  registerMotion();
  const defaults = sharedDefaults(surface, options);
  for (const { source, target } of sharedPairs(origin, surface)) {
    const mode = modeOf(source, target, defaults.split);
    const previous = flights.get(source);
    if (reduced()) {
      // No travel: the surface's piece fades in.
      if (mode !== 'none' && heading === 'in') {
        gsap.fromTo(target, { opacity: 0 }, { opacity: 1, duration: REDUCED_FADE, ease: 'power1.out', clearProps: 'opacity', overwrite: true });
      }
      continue;
    }
    const plan = planOf(source, target, origin, mode, defaults.stagger);
    if (!plan) {
      if (previous) drop(previous, { showSource: true });
      continue;
    }
    source.setAttribute(SHARED_HIDDEN, '');
    gsap.set(target, { opacity: 0 });
    if (previous && previous.pieces.length === plan.pieces.length) {
      // The opposite trip started before this one ended: carry on from where the copies are.
      if (previous.target !== target) gsap.set(previous.target, { clearProps: 'opacity' });
      previous.target = target;
      previous.stagger = plan.stagger;
      previous.pieces.forEach((piece, i) => {
        piece.source = plan.pieces[i].source;
        piece.target = plan.pieces[i].target;
      });
      fly(previous, heading, duration);
      continue;
    }
    if (previous) drop(previous, { showSource: false });
    const container = document.createElement('div');
    container.className = 'mk-shared-flight';
    container.setAttribute('aria-hidden', 'true');
    container.setAttribute('popover', 'manual');
    container.inert = true;
    Object.assign(container.style, {
      position: 'fixed',
      inset: 'auto',
      left: '0',
      top: '0',
      width: '0',
      height: '0',
      margin: '0',
      padding: '0',
      border: '0',
      background: 'transparent',
      overflow: 'visible',
      pointerEvents: 'none',
    });
    container.append(...plan.pieces.map((piece) => piece.el));
    document.body.append(container);
    if (typeof container.showPopover === 'function') container.showPopover();
    const flight: Flight = { source, target, container, pieces: plan.pieces, stagger: plan.stagger, heading, timeline: null };
    flights.set(source, flight);
    place(flight, heading === 'in' ? 'source' : 'target');
    fly(flight, heading, duration);
  }
}

/** Show the opener's shared pieces again and drop any copy still travelling (a surface closed without its animation). */
export function releaseShared(origin: HTMLElement | null | undefined) {
  if (!origin) return;
  for (const element of [origin, ...origin.querySelectorAll<HTMLElement>(`[${SHARED_HIDDEN}]`)]) {
    const flight = flights.get(element);
    if (flight) drop(flight, { showSource: true });
    element.removeAttribute(SHARED_HIDDEN);
  }
}

/** How many times an opener's surface opened: a copy that was closing can tell it opened again meanwhile. */
const epochs = new WeakMap<HTMLElement, number>();
export const shareEpoch = (origin: HTMLElement | null | undefined) => (origin ? (epochs.get(origin) ?? 0) : 0);

/** The opener's pieces travel into the surface; they stay hidden at home until it closes. */
export function shareInto(origin: HTMLElement, surface: HTMLElement, duration: number = TIMING.dialog.open, options?: SharedOptions) {
  epochs.set(origin, shareEpoch(origin) + 1);
  if (options?.off) return;
  begin(origin, surface, 'in', duration, options);
}

/** The surface's pieces travel back home and show there again. */
export function shareBack(surface: HTMLElement, origin: HTMLElement, duration: number = TIMING.dialog.close, options?: SharedOptions) {
  if (options?.off) return;
  begin(origin, surface, 'out', duration, options);
}
