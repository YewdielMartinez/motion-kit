import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { splitGraphemes } from '../../core/split';
import { inert, type Instance } from '../../core/types';

export interface FontCycleFace {
  /** A font supplied by the application. No font files are downloaded by this recipe. */
  family?: string;
  axes?: Readonly<Record<string, number>>;
  weight?: number;
  style?: 'normal' | 'italic' | 'oblique';
}

export interface FontCycleOptions {
  text?: string;
  /** Alternated per character; the second face rolls in on hover or focus. */
  faces?: readonly [FontCycleFace, FontCycleFace];
  /** Seconds per character. */
  duration?: number;
  /** Seconds between characters. */
  stagger?: number;
  /** Optional decorative artwork owned by the consumer. Hidden with reduced motion. */
  overlaySrc?: string;
}

export interface FontCycleInstance extends Instance {
  play(): void;
  reset(): void;
  readonly active: boolean;
}

function applyFace(element: HTMLElement, face: FontCycleFace) {
  if (face.family) element.style.fontFamily = face.family;
  if (face.weight !== undefined) element.style.fontWeight = String(face.weight);
  if (face.style) element.style.fontStyle = face.style;
  const axes = Object.entries(face.axes ?? {}).filter(([tag, value]) => /^[\w ]{4}$/.test(tag) && Number.isFinite(value));
  if (axes.length) element.style.fontVariationSettings = axes.map(([tag, value]) => `"${tag}" ${value}`).join(', ');
}

/** Alternating variable-font faces in a masked, reversible character roll. */
export function createFontCycle(root: HTMLElement | null, options: FontCycleOptions = {}): FontCycleInstance {
  if (!root || typeof document === 'undefined') return inert({ play() {}, reset() {}, active: false });
  registerMotion();
  const scope = createScope();
  const original = [...root.childNodes];
  const text = options.text ?? root.textContent ?? '';
  const faces = options.faces ?? [
    { weight: 500, axes: { wght: 500, wdth: 75 } },
    { family: root.dataset.mkFontAlternate, weight: 900, axes: { wght: 900, wdth: 125 } },
  ];
  const duration = Math.max(0, options.duration ?? 0.6);
  const stagger = Math.max(0, options.stagger ?? 0.035);
  const tracks: HTMLElement[] = [];
  let animation: gsap.core.Tween | undefined;
  let active = false;
  let hovered = false;
  let focused = false;

  const copy = document.createElement('span');
  copy.className = 'mk-font-cycle__accessible';
  copy.textContent = text;
  const visual = document.createElement('span');
  visual.className = 'mk-font-cycle__visual';
  visual.setAttribute('aria-hidden', 'true');
  for (const [index, letter] of splitGraphemes(text, Number.MAX_SAFE_INTEGER).entries()) {
    const character = document.createElement('span');
    character.className = 'mk-font-cycle__char';
    const track = document.createElement('span');
    track.className = 'mk-font-cycle__track';
    for (let side = 0; side < 2; side++) {
      const face = document.createElement('span');
      face.className = 'mk-font-cycle__face';
      face.textContent = letter === ' ' ? '\u00a0' : letter;
      applyFace(face, faces[(index + side) % 2]!);
      const sizer = face.cloneNode(true) as HTMLElement;
      sizer.className = 'mk-font-cycle__sizer';
      character.append(sizer);
      track.append(face);
    }
    character.append(track);
    visual.append(character);
    tracks.push(track);
  }
  root.replaceChildren(copy, visual);
  const overlaySrc = options.overlaySrc ?? root.dataset.mkFontOverlay;
  if (overlaySrc) {
    const overlay = document.createElement('img');
    overlay.className = 'mk-font-cycle__overlay';
    overlay.alt = '';
    overlay.setAttribute('aria-hidden', 'true');
    scope.attr(root, 'data-mk-font-overlay-ready', null);
    const loaded = () => {
      if (!scope.disposed) scope.attr(root, 'data-mk-font-overlay-ready', overlay.naturalWidth > 0 ? '' : null);
    };
    scope.on(overlay, 'load', loaded);
    scope.on(overlay, 'error', () => {
      if (!scope.disposed) scope.attr(root, 'data-mk-font-overlay-ready', null);
    });
    overlay.src = overlaySrc;
    root.append(overlay);
    if (overlay.complete) loaded();
  }
  scope.add(() => root.replaceChildren(...original));
  scope.attr(root, 'class', `${root.className} mk-font-cycle`.trim());
  scope.attr(root, 'data-mk-ready', '');

  const setActive = (next: boolean) => {
    if (scope.disposed || next === active) return;
    active = next;
    scope.attr(root, 'data-mk-active', next ? '' : null);
    animation?.kill();
    if (reduced() || duration === 0) gsap.set(tracks, { yPercent: next ? -50 : 0 });
    else animation = gsap.to(tracks, { yPercent: next ? -50 : 0, duration, stagger, ease: 'power3.out', overwrite: true });
  };
  scope.on(root, 'mouseenter', () => { hovered = true; setActive(true); });
  scope.on(root, 'mouseleave', () => { hovered = false; setActive(focused); });
  scope.on(root, 'focusin', () => { focused = true; setActive(true); });
  scope.on(root, 'focusout', (event) => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
    focused = false;
    setActive(hovered);
  });
  scope.add(() => animation?.kill());
  return { play: () => setActive(true), reset: () => setActive(false), get active() { return active; }, destroy: () => scope.dispose() };
}
