import { gsap, registerMotion } from '../../core/gsap';
import { subscribe } from '../../core/loop';
import { bindPointer, pointer } from '../../core/pointer';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { blurIn, press, shake } from '../../motion/micro';
import { createGoo } from '../blob-nav/goo';

/*
 * AiMascot: a soft mochi with two ear nubs, a face and moods. One rig, one loop.
 *
 * Every state is a target pose (LOOKS); every number of the pose is a spring,
 * so a change at any moment retargets from wherever the character is and
 * nothing has to finish before anything else. What is not a target is physics:
 * a hop is a ballistic arc that squashes on landing, the ears lag behind the
 * body, a poke shakes the outline. Breathing, blinks, glances and the level
 * are layered on top every frame.
 *
 * The drawing is vector and stays crisp from a 32 px avatar up: the body is one
 * <path> (a super-ellipse in polar form with two gaussian ears, so a nub is
 * filleted into the body by construction); squash, lean and hop are a matrix on
 * its group, and the same matrix carries the face. The eyes and the mouth are
 * "lenses", a closed path given by half width, top and bottom bulge, which is
 * how an oval eye turns into a smile, a closed lid or a worried slit without
 * swapping shapes.
 *
 * Typing is the body itself: two dots hide under the body and a third under its
 * centre; while the goo of components/blob-nav/goo.ts is warm the body contracts
 * into the middle dot and the side dots squeeze out with liquid necks. The goo
 * cools once they have parted, so they bounce sharp, and melts them back.
 *
 * Cost: one subscription to the kit's shared ticker, only while it is near the
 * viewport and the page is visible. No layout read per frame: the position is
 * cached and refreshed on scroll, resize or every couple of seconds while the
 * eyes follow the pointer. Touch pointers are never followed.
 * Reduced motion: no loop at all. States change at once and each face stays
 * readable; setLevel still answers; `typing` is three still dots.
 */

export type AiMascotState = 'idle' | 'listening' | 'thinking' | 'typing' | 'speaking' | 'happy' | 'error' | 'sleeping';

export type AiMascotLabels = Partial<Record<AiMascotState, string>>;

export interface AiMascotOptions {
  /** Default 'idle'. */
  state?: AiMascotState;
  /** The voice's level, 0…1 (default 0). Moves `listening` and `speaking`. */
  level?: number;
  /** Width and height in px. Default: the CSS size (--mk-ai-mascot-size, 96 px). */
  size?: number | null;
  /** Up to three CSS colours for the body. Default: --mk-chart-1, --mk-chart-7, --mk-chart-5. null = back to the default. */
  colors?: string[] | null;
  /** A button that reacts to press, click and keyboard (default false: role="img"). */
  interactive?: boolean;
  /** The eyes follow the pointer in idle and listening (default true; never on touch). */
  follow?: boolean;
  /** Natural random blinks (default true). */
  blink?: boolean;
  /** The accessible name of each state (default in Spanish). */
  labels?: AiMascotLabels;
  /** It was pressed, clicked or activated with the keyboard (or poke() was called). */
  onPoke?: () => void;
  onStateChange?: (state: AiMascotState, previous: AiMascotState) => void;
}

export interface AiMascotInstance extends Instance {
  /** Change state; the running pose retargets, it never restarts. */
  setState(state: AiMascotState): void;
  readonly state: AiMascotState;
  /** The level it follows, 0…1. Fine to call every frame. */
  setLevel(level: number): void;
  readonly level: number;
  /** The reaction to a press: a bounce, a hop and a smile. Fires onPoke and mk:poke. */
  poke(): void;
  /** Change any option live. */
  set(options: AiMascotOptions): void;
}

export const AI_MASCOT_STATES: readonly AiMascotState[] = ['idle', 'listening', 'thinking', 'typing', 'speaking', 'happy', 'error', 'sleeping'];

const LABELS: Record<AiMascotState, string> = {
  idle: 'Asistente en reposo',
  listening: 'Asistente escuchando',
  thinking: 'Asistente pensando',
  typing: 'Asistente escribiendo',
  speaking: 'Asistente hablando',
  happy: 'Asistente contento',
  error: 'Asistente con un problema',
  sleeping: 'Asistente dormido',
};

/** A target pose. Units are those of the 120-wide viewBox, except where noted. */
interface Look {
  /** Vertical stretch; negative squashes, keeping the volume. */
  stretch: number;
  swell: number;
  /** Horizontal shear: the top goes this far per unit of height. */
  lean: number;
  /** −1 folded, 0 at rest, 1 perked. */
  earUp: number;
  /** How far down the sides the ears sit. */
  earOut: number;
  eyeW: number;
  eyeTop: number;
  eyeBot: number;
  /** Degrees: the inner ends rise, a worried look. */
  eyeTilt: number;
  eyeY: number;
  mouthW: number;
  mouthTop: number;
  mouthBot: number;
  mouthX: number;
  cheek: number;
  brow: number;
  gazeX: number;
  gazeY: number;
  /** Opacity of the inner sheen. */
  sheen: number;
  /** Its turns per second. */
  spin: number;
  /** Error tint and sleeping dim (opacity). */
  alert: number;
  dim: number;
  glow: number;
  /** Breathing: depth (stretch) and breaths per second. */
  breath: number;
  tempo: number;
}

const REST: Look = {
  stretch: 0,
  swell: 1,
  lean: 0,
  earUp: 0,
  earOut: 0,
  eyeW: 5.2,
  eyeTop: 7.4,
  eyeBot: 7.4,
  eyeTilt: 0,
  eyeY: 0,
  mouthW: 3.1,
  mouthTop: -0.9,
  mouthBot: 2.1,
  mouthX: 0,
  cheek: 0.42,
  brow: 0,
  gazeX: 0,
  gazeY: 0,
  sheen: 0.22,
  spin: 0.05,
  alert: 0,
  dim: 0,
  glow: 0.6,
  breath: 0.016,
  tempo: 0.24,
};

const LOOKS: Record<AiMascotState, Look> = {
  idle: REST,
  // Leans in: bigger, ears up, eyes wide.
  listening: { ...REST, stretch: 0.03, swell: 1.055, earUp: 1, earOut: -0.18, eyeW: 5.9, eyeTop: 9, eyeBot: 8.7, eyeY: -0.5, mouthW: 2.3, mouthTop: 0.8, mouthBot: 1.7, cheek: 0.55, sheen: 0.32, spin: 0.08, glow: 0.9, breath: 0.01, tempo: 0.3 },
  // Eyes up and away, a raised brow, the mouth pursed to one side; the sheen turns inside.
  thinking: { ...REST, stretch: 0.015, earUp: 0.2, earOut: 0.1, eyeW: 4.8, eyeTop: 7, eyeBot: 6.3, eyeY: -1.4, mouthW: 1.8, mouthTop: 1.2, mouthBot: 1.4, mouthX: 3.4, cheek: 0.26, brow: 0.7, gazeY: -0.9, sheen: 1, spin: 0.42, glow: 0.85, breath: 0.012, tempo: 0.22 },
  typing: { ...REST, sheen: 0.4, spin: 0.2, glow: 0.8 },
  speaking: { ...REST, stretch: 0.01, swell: 1.02, earUp: 0.4, eyeTop: 7.2, eyeBot: 7, mouthW: 3.5, mouthTop: 0.3, mouthBot: 1.5, cheek: 0.55, sheen: 0.36, spin: 0.1, glow: 0.85, breath: 0.008, tempo: 0.3 },
  // Eyes curved up, an open smile, full blush.
  happy: { ...REST, stretch: 0.02, swell: 1.03, earUp: 0.8, earOut: 0.22, eyeW: 6.8, eyeTop: 6.4, eyeBot: -3.1, mouthW: 5.5, mouthTop: -0.8, mouthBot: 6.2, cheek: 1, sheen: 0.45, spin: 0.14, glow: 1, breath: 0.014, tempo: 0.42 },
  // Slanted eyes under worried brows, ears down, a small frown and the error tint.
  error: { ...REST, stretch: -0.03, swell: 0.98, earUp: -0.8, earOut: 0.7, eyeW: 5.1, eyeTop: 5.6, eyeBot: 7.2, eyeTilt: 15, eyeY: 0.6, mouthW: 3.3, mouthTop: 2.1, mouthBot: -1, cheek: 0.1, brow: 1, gazeY: 0.2, sheen: 0.08, alert: 0.5, glow: 0.45, breath: 0.012, tempo: 0.5 },
  // Lids down, ears folded, sunk and dimmed; slow, deep breaths.
  sleeping: { ...REST, stretch: -0.05, earUp: -1, earOut: 0.6, eyeW: 5.7, eyeTop: -1.7, eyeBot: 3.5, mouthW: 1.7, mouthTop: 1, mouthBot: 1.3, cheek: 0.42, sheen: 0.05, spin: 0.02, dim: 0.2, glow: 0.24, breath: 0.036, tempo: 0.13 },
};

const KEYS = Object.keys(REST) as Array<keyof Look>;

/** [stiffness, damping] of each part: a jelly body, a quick face, floppy ears, slow light. */
const JELLY: readonly [number, number] = [260, 17];
const BODY: readonly [number, number] = [170, 16];
const EARS: readonly [number, number] = [130, 9];
const FACE: readonly [number, number] = [420, 34];
const LIPS: readonly [number, number] = [520, 42];
const EYES: readonly [number, number] = [210, 25];
const LIGHT: readonly [number, number] = [64, 15];
const SPRINGS: Record<keyof Look, readonly [number, number]> = {
  stretch: JELLY,
  swell: BODY,
  lean: BODY,
  earUp: EARS,
  earOut: EARS,
  eyeW: FACE,
  eyeTop: FACE,
  eyeBot: FACE,
  eyeTilt: FACE,
  eyeY: FACE,
  mouthW: LIPS,
  mouthTop: LIPS,
  mouthBot: LIPS,
  mouthX: FACE,
  cheek: LIGHT,
  brow: FACE,
  gazeX: EYES,
  gazeY: EYES,
  sheen: LIGHT,
  spin: LIGHT,
  alert: LIGHT,
  dim: LIGHT,
  glow: LIGHT,
  breath: LIGHT,
  tempo: LIGHT,
};

// The drawing (viewBox 0 0 120 120).
const CX = 60;
const CY = 62;
const GROUND = 96;
const HALF_PI = Math.PI / 2;
const EYE_X = 17.5;
const EYE_Y = 65;
const MOUTH_Y = 77.5;

// The dots of `typing`.
const DOT_R = 12;
const DOT_GAP = 31;
const DOT_Y = 66;
const DOT_ARC = 6;
const DOT_HOP = 15;
const DOT_RATE = 1.15;

// A hop, in units per second.
const JUMP = 190;
const GRAVITY = 1100;
const WINDUP = 0.09;
// `melt` is a critically damped spring.
const MELT_K = 72;
const MELT_C = 2 * Math.sqrt(MELT_K);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const finite = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
const smooth = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const n2 = (value: number) => (Math.round(value * 100) / 100).toString();
const n3 = (value: number) => (Math.round(value * 1000) / 1000).toString();

/** The resting body, sampled once: a super-ellipse, rounder above and flatter on its base. */
const POINTS = 44;
const HULL = /*#__PURE__*/ (() => {
  const angle = new Float64Array(POINTS);
  const cos = new Float64Array(POINTS);
  const sin = new Float64Array(POINTS);
  const radius = new Float64Array(POINTS);
  for (let i = 0; i < POINTS; i++) {
    const a = -Math.PI + (i / POINTS) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const power = s < 0 ? 2.12 : 2.7;
    const half = s < 0 ? 38 : 34;
    angle[i] = a;
    cos[i] = c;
    sin[i] = s;
    radius[i] = 1 / Math.pow(Math.pow(Math.abs(c) / 43, power) + Math.pow(Math.abs(s) / half, power), 1 / power);
  }
  return { angle, cos, sin, radius };
})();

/** A closed shape from half width and top and bottom bulge: an oval, a smile, a lid, a line. */
const lens = (x: number, y: number, width: number, top: number, bottom: number) => {
  const up = n2(y - (top * 4) / 3);
  const down = n2(y + (bottom * 4) / 3);
  const left = n2(x - width);
  const right = n2(x + width);
  const mid = n2(y);
  return `M${left} ${mid}C${left} ${up} ${right} ${up} ${right} ${mid}C${right} ${down} ${left} ${down} ${left} ${mid}Z`;
};

/** The character. Ids are per instance: several mascots share a page. */
const markup = (id: string) => `
<span data-mk-part="rig">
  <span data-mk-part="glow"></span>
  <span data-mk-part="shadow"></span>
  <span data-mk-part="goo">
    <svg viewBox="0 0 120 120" focusable="false">
      <defs>
        <linearGradient id="${id}-fill" data-mk-part="fill" gradientUnits="userSpaceOnUse" x1="20" y1="26" x2="100" y2="98">
          <stop offset="0" style="stop-color:var(--mk-ai-mascot-c1)"></stop>
          <stop offset="0.54" style="stop-color:var(--mk-ai-mascot-c2)"></stop>
          <stop offset="1" style="stop-color:var(--mk-ai-mascot-c3)"></stop>
        </linearGradient>
        <radialGradient id="${id}-bloom"><stop offset="0" stop-color="#fff" stop-opacity="0.72"></stop><stop offset="1" stop-color="#fff" stop-opacity="0"></stop></radialGradient>
        <radialGradient id="${id}-soft"><stop offset="0" stop-color="#fff" stop-opacity="0.8"></stop><stop offset="1" stop-color="#fff" stop-opacity="0"></stop></radialGradient>
        <radialGradient id="${id}-depth" gradientUnits="userSpaceOnUse" cx="56" cy="46" r="66">
          <stop offset="0.56" style="stop-color:var(--mk-ai-mascot-depth)" stop-opacity="0"></stop>
          <stop offset="1" style="stop-color:var(--mk-ai-mascot-depth)" stop-opacity="0.62"></stop>
        </radialGradient>
        ${[1, 2, 3]
          .map(
            (n) => `<radialGradient id="${id}-dot${n}" cx="0.36" cy="0.28" r="0.86">
          <stop offset="0" style="stop-color:color-mix(in srgb, var(--mk-ai-mascot-c${n}) 56%, #fff)"></stop>
          <stop offset="0.62" style="stop-color:var(--mk-ai-mascot-c${n})"></stop>
          <stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-ai-mascot-c${n}) 74%, var(--mk-ai-mascot-depth))"></stop>
        </radialGradient>`,
          )
          .join('')}
        <clipPath id="${id}-clip"><path data-mk-part="contour"></path></clipPath>
      </defs>
      <ellipse data-mk-part="dot" fill="url(#${id}-dot1)" rx="0" ry="0"></ellipse>
      <ellipse data-mk-part="dot" fill="url(#${id}-dot2)" rx="0" ry="0"></ellipse>
      <ellipse data-mk-part="dot" fill="url(#${id}-dot3)" rx="0" ry="0"></ellipse>
      <g data-mk-part="body">
        <path data-mk-part="outline" fill="url(#${id}-fill)"></path>
        <g clip-path="url(#${id}-clip)">
          <g data-mk-part="sheen">
            <ellipse cx="84" cy="44" rx="30" ry="19" fill="url(#${id}-soft)"></ellipse>
            <ellipse cx="34" cy="84" rx="24" ry="15" fill="url(#${id}-soft)" opacity="0.7"></ellipse>
          </g>
          <circle cx="36" cy="36" r="40" fill="url(#${id}-bloom)"></circle>
          <circle cx="60" cy="60" r="72" fill="url(#${id}-depth)"></circle>
          <rect data-mk-part="alert" width="120" height="120" opacity="0"></rect>
          <rect data-mk-part="dim" width="120" height="120" opacity="0"></rect>
          <path data-mk-part="contour" fill="none" stroke="#fff" stroke-opacity="0.08" stroke-width="7"></path>
          <path data-mk-part="contour" fill="none" stroke="#fff" stroke-opacity="0.16" stroke-width="2.4"></path>
        </g>
      </g>
    </svg>
  </span>
  <svg data-mk-part="face" viewBox="0 0 120 120" focusable="false">
    <g data-mk-part="features">
      <ellipse data-mk-part="cheek" cx="${CX - 29}" cy="77" rx="7.4" ry="4.4"></ellipse>
      <ellipse data-mk-part="cheek" cx="${CX + 29}" cy="77" rx="7.4" ry="4.4"></ellipse>
      <path data-mk-part="brow"></path>
      <path data-mk-part="brow"></path>
      <path data-mk-part="eye"></path>
      <path data-mk-part="eye"></path>
      <circle data-mk-part="spark" r="2"></circle>
      <circle data-mk-part="spark" r="0.95"></circle>
      <circle data-mk-part="spark" r="2"></circle>
      <circle data-mk-part="spark" r="0.95"></circle>
      <path data-mk-part="mouth"></path>
    </g>
    <path data-mk-part="zed" d="M0 0h5.6L0 6.6h5.6" opacity="0"></path>
    <path data-mk-part="zed" d="M0 0h5.6L0 6.6h5.6" opacity="0"></path>
  </svg>
</span>`;

let sequence = 0;

export function createAiMascot(root: HTMLElement | null, options: AiMascotOptions = {}): AiMascotInstance {
  if (!root) {
    warnOnce('ai-mascot: missing root');
    return inert({ setState() {}, state: 'idle' as AiMascotState, setLevel() {}, level: 0, poke() {}, set() {} });
  }
  registerMotion();
  const scope = createScope();
  const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let still = reduced();

  let state: AiMascotState = AI_MASCOT_STATES.includes(options.state as AiMascotState) ? options.state! : 'idle';
  let target = clamp(finite(options.level, 0), 0, 1);
  let interactive = Boolean(options.interactive);
  let follow = options.follow !== false;
  let blinking = options.blink !== false;
  let labels = options.labels ?? {};
  let onPoke = options.onPoke;
  let onStateChange = options.onStateChange;
  let size: number | null = null;

  // ── Markup: everything lives in one wrapper the instance adds and removes.
  const stage = document.createElement('span');
  stage.dataset.mkPart = 'stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = markup(`mk-mascot-${++sequence}`);
  root.append(stage);
  scope.add(() => stage.remove());

  const part = <E extends Element>(name: string) => stage.querySelector<E>(`[data-mk-part="${name}"]`)!;
  const parts = <E extends Element>(name: string) => [...stage.querySelectorAll<E>(`[data-mk-part="${name}"]`)];
  const rig = part<HTMLElement>('rig');
  const glow = part<HTMLElement>('glow');
  const shadow = part<HTMLElement>('shadow');
  const layer = part<HTMLElement>('goo');
  const fill = part<SVGElement>('fill');
  const body = part<SVGElement>('body');
  const outline = part<SVGElement>('outline');
  // Copies of the outline (the clip of the light and two rims). Real paths, not <use>: Chromium does not
  // redraw a clip whose <use> points at a path that changes, and the light inside would vanish.
  const contours = parts<SVGElement>('contour');
  const sheen = part<SVGElement>('sheen');
  const alert = part<SVGElement>('alert');
  const dim = part<SVGElement>('dim');
  const features = part<SVGElement>('features');
  const dots = parts<SVGElement>('dot');
  const eyes = parts<SVGElement>('eye');
  const brows = parts<SVGElement>('brow');
  const sparks = parts<SVGElement>('spark');
  const cheeks = parts<SVGElement>('cheek');
  const mouth = part<SVGElement>('mouth');
  const zeds = parts<SVGElement>('zed');

  const goo = createGoo(stage, layer, { strength: 5 });
  scope.add(() => goo.destroy());
  scope.add(() => gsap.killTweensOf([stage, rig]));

  const put = (el: Element, name: string, value: string) => {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };

  // ── The root: size, colours and role; every inline property is given back on destroy.
  const originalStyle = root.getAttribute('style');
  const written = new Set<string>();
  const setVar = (name: string, value: string | null) => {
    if (value === null) {
      root.style.removeProperty(name);
      written.delete(name);
    } else {
      root.style.setProperty(name, value);
      written.add(name);
    }
  };
  scope.add(() => {
    for (const name of written) root.style.removeProperty(name);
    if (originalStyle === null) {
      if (root.getAttribute('style') === '') root.removeAttribute('style');
      return;
    }
    // Same declarations as before: give back the author's exact text.
    const probe = document.createElement('span');
    probe.setAttribute('style', originalStyle);
    if (probe.style.cssText === root.style.cssText) root.setAttribute('style', originalStyle);
  });

  /** Size in px, and what depends on it: the goo's blur and the optical size of the face. */
  let px = 96;
  let optical = 1;
  const measure = () => {
    px = size ?? (root.offsetWidth || 96);
    goo.strength = clamp(px * 0.056, 1.6, 11);
    optical = clamp(1.26 - ((px - 32) / 96) * 0.26, 1, 1.26);
  };
  const applySize = (next: AiMascotOptions['size']) => {
    size = typeof next === 'number' && Number.isFinite(next) && next > 0 ? next : null;
    setVar('--mk-ai-mascot-size', size === null ? null : `${size}px`);
    measure();
  };
  const applyColors = (colors: AiMascotOptions['colors']) => {
    const list = Array.isArray(colors) ? colors.filter((color) => typeof color === 'string' && color.trim()) : [];
    for (let n = 1; n <= 3; n++) setVar(`--mk-ai-mascot-c${n}`, list.length ? list[(n - 1) % list.length]!.trim() : null);
  };
  const applyRole = () => {
    scope.attr(root, 'role', interactive ? 'button' : 'img');
    scope.attr(root, 'tabindex', interactive ? '0' : null);
    scope.attr(root, 'aria-label', labels[state] ?? LABELS[state]);
  };
  applySize(options.size);
  applyColors(options.colors);
  applyRole();
  scope.attr(root, 'data-mk-state', state);

  // ── Pose: where the rig is, how fast it goes, and where it wants to be.
  const pose: Look = { ...LOOKS[state] };
  const speed = Object.fromEntries(KEYS.map((key) => [key, 0])) as Record<keyof Look, number>;
  const aim: Look = { ...pose };
  let melt = state === 'typing' ? 1 : 0;
  let meltSpeed = 0;
  let drawn = target;
  let time = Math.random() * 20;
  let phase = Math.random() * 6;
  let spin = 0;
  // A hop.
  let lift = 0;
  let liftSpeed = 0;
  let windup = 0;
  let power = 0;
  let nextHop = 0;
  let jiggle = 0;
  // Dots asked to jump higher by a poke.
  let kick = 0;
  // Blinks and glances.
  let blinkIn = 0.8 + Math.random() * 2.4;
  let blinkAt = -1;
  let blink = 0;
  let glanceIn = 1.5 + Math.random() * 3;
  let glanceX = 0;
  let glanceY = 0;
  let glancing = false;
  // Input.
  let joy = false;
  let joyTimer: ReturnType<typeof setTimeout> | null = null;
  let hovered = false;
  let held = false;
  let fedAt = -10;
  // Where the eyes look from: the mascot's centre, cached.
  let cx = 0;
  let cy = 0;
  let age = Infinity;
  let touch = false;
  let releasePointer: (() => void) | null = null;
  let hot = false;

  const expression = () => (joy && state !== 'typing' ? LOOKS.happy : LOOKS[state]);

  /** The voice the face follows: setLevel(), or a soft chatter if `speaking` is left without one. */
  const voice = () => {
    if (state !== 'speaking' || still || target > 0 || time - fedAt < 0.7) return target;
    return 0.24 + 0.24 * Math.sin(time * 10.5) * Math.sin(time * 3.3) + 0.12 * Math.sin(time * 6.1);
  };

  /** The pose this frame wants: the state's look plus level and touch. */
  const compose = () => {
    const look = expression();
    Object.assign(aim, look);
    if (look === LOOKS.speaking) {
      // Squash and stretch on the syllables; the mouth opens and the eyes narrow a little.
      aim.stretch += (drawn - 0.3) * 0.17;
      aim.earUp += drawn * 0.7;
      aim.mouthW += drawn * 1.3;
      aim.mouthTop += drawn * 3.2;
      aim.mouthBot += drawn * 5.6;
      aim.eyeTop -= drawn * 0.9;
      aim.glow += drawn * 0.25;
    } else if (look === LOOKS.listening) {
      aim.swell += drawn * 0.055;
      aim.earUp += drawn * 0.7;
      aim.eyeTop += drawn * 0.9;
      aim.glow += drawn * 0.45;
    }
    if (hovered) {
      aim.earUp += 0.4;
      aim.stretch += 0.016;
      aim.eyeTop *= 1.07;
      aim.eyeBot *= 1.07;
    }
    if (held) {
      aim.stretch -= 0.16;
      aim.eyeTop *= 0.72;
      aim.eyeBot *= 0.72;
    }
  };

  /** Everything is drawn from the pose; nothing is measured. */
  const draw = () => {
    const shrink = smooth(0.02, 0.8, melt);
    const spread = smooth(0.1, 1, melt);
    const solid = 1 - shrink;

    // The body's matrix: squash about the ground, lean about the ground, hop.
    const wave = still ? 0 : Math.sin(phase) * pose.breath;
    const stretch = pose.stretch + wave;
    const sx = lerp(1, pose.swell * (1 - stretch * 0.62), solid);
    const sy = lerp(1, pose.swell * (1 + stretch), solid);
    const shear = (pose.lean + pose.gazeX * 0.035) * solid;
    const up = lift * solid;
    const e = CX * (1 - sx) + shear * GROUND;
    const f = GROUND * (1 - sy) - up;
    const matrix = `matrix(${n3(sx)} 0 ${n3(-shear)} ${n3(sy)} ${n2(e)} ${n2(f)})`;
    put(body, 'transform', matrix);

    // The outline: gaussian ears that turn with the head, a slow jelly wobble, and the melt.
    const earRise = lerp(10.4 + 5.2 * pose.earUp, 0, smooth(0, 0.4, melt));
    const earWidth = 0.175 - 0.02 * pose.earUp;
    const earSide = 0.68 + 0.5 * pose.earOut;
    const turn = pose.gazeX * 0.12;
    const left = -HALF_PI - earSide + turn;
    const right = -HALF_PI + earSide + turn;
    const wobble = still ? 0 : 0.28 + jiggle * 2.6 + drawn * 0.5;
    const toward = DOT_R * 0.62;
    const middleY = lerp(CY, DOT_Y - DOT_ARC, shrink);
    const { angle, cos, sin, radius } = HULL;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < POINTS; i++) {
      const a = angle[i]!;
      const toLeft = (a - left) / earWidth;
      const toRight = (a - right) / earWidth;
      let r = radius[i]! + earRise * (Math.exp(-toLeft * toLeft) + Math.exp(-toRight * toRight));
      if (wobble) r += wobble * (0.6 * Math.sin(2 * a + time * 2.1) + 0.4 * Math.sin(3 * a - time * 1.7));
      r = lerp(r, toward, shrink);
      xs.push(CX + cos[i]! * r);
      ys.push(middleY + sin[i]! * r);
    }
    // A closed Catmull-Rom through the samples.
    let d = `M${n2(xs[0]!)} ${n2(ys[0]!)}`;
    for (let i = 0; i < POINTS; i++) {
      const p0 = (i + POINTS - 1) % POINTS;
      const p2 = (i + 1) % POINTS;
      const p3 = (i + 2) % POINTS;
      d += `C${n2(xs[i]! + (xs[p2]! - xs[p0]!) / 6)} ${n2(ys[i]! + (ys[p2]! - ys[p0]!) / 6)} ${n2(xs[p2]! - (xs[p3]! - xs[i]!) / 6)} ${n2(ys[p2]! - (ys[p3]! - ys[i]!) / 6)} ${n2(xs[p2]!)} ${n2(ys[p2]!)}`;
    }
    d += 'Z';
    put(outline, 'd', d);
    for (const contour of contours) put(contour, 'd', d);
    put(body, 'opacity', n3(1 - smooth(0.9, 0.99, melt)));

    // The dots: hidden under the body at 0, in an arc at 1.
    dots.forEach((dot, i) => {
      const side = i - 1;
      const x = lerp(CX + side * 19, CX + side * DOT_GAP, spread);
      let y = lerp(CY - (side ? 3 : 0), DOT_Y - (side ? 0 : DOT_ARC), spread);
      let squash = 0;
      if (!still && spread > 0.01) {
        const p = (((time * DOT_RATE - i * 0.17) % 1) + 1) % 1;
        const height = p < 0.6 ? Math.sin((p / 0.6) * Math.PI) : 0;
        y -= height * DOT_HOP * spread * (1 + kick);
        // Long while it flies fast, flat right after it lands.
        squash = p < 0.6 ? Math.abs(Math.cos((p / 0.6) * Math.PI)) * 0.14 * spread : -0.2 * Math.exp(-(p - 0.6) * 16) * spread;
      }
      const r = DOT_R * smooth(0, 0.3, melt);
      put(dot, 'cx', n2(x));
      put(dot, 'cy', n2(y));
      put(dot, 'rx', n2(r * (1 - squash * 0.7)));
      put(dot, 'ry', n2(r * (1 + squash)));
    });

    // The face: it rides the body's matrix and turns with the gaze; it sinks as the body melts.
    const face = 1 - smooth(0, 0.34, melt);
    const close = Math.max(blink, smooth(0, 0.3, melt));
    const gx = pose.gazeX;
    const gy = pose.gazeY;
    const inset = lerp(1, 0.7, shrink);
    put(features, 'transform', `translate(${n2(gx * 2.3)} ${n2(gy * 1.7)}) ${matrix} translate(${n2(CX * (1 - inset))} ${n2(EYE_Y * (1 - inset))}) scale(${n3(inset)})`);
    put(features, 'opacity', n3(face));
    const width = pose.eyeW * optical;
    const top = pose.eyeTop * optical * (1 - close);
    const bottom = pose.eyeBot * optical * (1 - close);
    const open = smooth(3.2, 7, Math.min(top, bottom) + 1.6) * (1 - close);
    const eyeX = EYE_X + (optical - 1) * 4;
    const eyeY = EYE_Y + pose.eyeY + gy * 2.7;
    eyes.forEach((eye, i) => {
      const side = i ? 1 : -1;
      const x = CX + side * eyeX + gx * 3.4;
      put(eye, 'd', lens(x, eyeY, width, top, bottom));
      put(eye, 'transform', `rotate(${n2(side * pose.eyeTilt)} ${n2(x)} ${n2(eyeY)})`);
      const brow = brows[i]!;
      const rise = eyeY - Math.max(top, 3) - 5 - (side < 0 ? pose.brow * 2.4 : 0);
      put(brow, 'd', `M${n2(x - 5)} ${n2(rise)}L${n2(x + 5)} ${n2(rise)}`);
      put(brow, 'transform', `rotate(${n2(side * pose.eyeTilt * 1.4)} ${n2(x)} ${n2(rise)})`);
      put(brow, 'opacity', n3(pose.brow));
      const big = sparks[i * 2]!;
      const small = sparks[i * 2 + 1]!;
      put(big, 'cx', n2(x - 1.7 * optical + gx * 1.1));
      put(big, 'cy', n2(eyeY - top * 0.44 + gy * 0.8));
      put(big, 'opacity', n3(open));
      put(small, 'cx', n2(x + 1.9 * optical + gx * 0.7));
      put(small, 'cy', n2(eyeY + bottom * 0.4 + gy * 0.5));
      put(small, 'opacity', n3(open * 0.8));
    });
    put(mouth, 'd', lens(CX + pose.mouthX + gx * 2.2, MOUTH_Y + gy * 1.2, pose.mouthW, pose.mouthTop, pose.mouthBot));
    for (const cheek of cheeks) put(cheek, 'opacity', n3(pose.cheek));

    // Light: the colours flow and the sheen turns inside the body.
    const turnDeg = n2(spin * 360);
    put(fill, 'gradientTransform', `rotate(${n2(spin * 120)} ${CX} ${CY})`);
    put(sheen, 'transform', `rotate(${turnDeg} ${CX} ${CY})`);
    put(sheen, 'opacity', n3(clamp(pose.sheen, 0, 1)));
    put(alert, 'opacity', n3(clamp(pose.alert, 0, 1)));
    put(dim, 'opacity', n3(clamp(pose.dim, 0, 1)));

    // The floor light under it thins while it is in the air.
    const air = clamp(up / 26, 0, 1);
    glow.style.opacity = n3(clamp(pose.glow, 0, 1));
    glow.style.transform = `translateY(${n2((-up / 120) * 100 * 0.4)}%) scale(${n3(1 + drawn * 0.1)})`;
    shadow.style.opacity = n3(lerp(0.8, 0.32, air));
    shadow.style.transform = `scale(${n3(sx * (1 - air * 0.3))}, 1)`;

    // Sleeping: two small z float up.
    const asleep = smooth(0.05, 0.16, pose.dim) * (still || px < 44 ? 0 : 1);
    zeds.forEach((zed, i) => {
      const t = (((time * 0.3 + i * 0.5) % 1) + 1) % 1;
      const scale = 0.62 + t * 0.62;
      put(zed, 'transform', `translate(${n2(96 + t * 6 + i * 2)} ${n2(40 - t * 26)}) scale(${n3(scale)})`);
      put(zed, 'opacity', n3(asleep * Math.sin(t * Math.PI)));
    });
  };

  const launch = (strength: number) => {
    if (still || melt > 0.3) return;
    if (lift > 0 || windup > 0) {
      nextHop = strength;
      return;
    }
    windup = WINDUP;
    power = strength;
  };

  const locate = () => {
    const rect = root.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    age = 0;
  };

  /** Where the eyes want to go: the pointer, a thought, or a glance around. */
  const lookAround = (seconds: number) => {
    const free = state === 'idle' || state === 'listening';
    const tracking = free && releasePointer !== null && pointer.active && !touch;
    if (tracking) {
      if (age++ > 120) locate();
      const dx = pointer.x - cx;
      const dy = pointer.y - cy;
      const distance = Math.hypot(dx, dy) || 1;
      const pull = (distance / (distance + Math.max(px * 1.2, 110))) * 1.45;
      aim.gazeX += clamp((dx / distance) * pull, -1, 1);
      aim.gazeY += clamp((dy / distance) * pull, -1, 1);
      aim.lean += clamp((dx / distance) * pull, -1, 1) * 0.03;
      return;
    }
    if (state === 'thinking') {
      aim.gazeX += Math.sin(time * 0.62) * 0.62 + Math.sin(time * 1.7) * 0.12;
      aim.gazeY += Math.sin(time * 0.41) * 0.12;
      aim.lean += Math.sin(time * 0.62) * 0.03;
      return;
    }
    if (!free) return;
    glanceIn -= seconds;
    if (glanceIn <= 0) {
      glancing = !glancing;
      glanceX = glancing ? (Math.random() - 0.5) * 1.5 : 0;
      glanceY = glancing ? (Math.random() - 0.6) * 0.8 : 0;
      glanceIn = glancing ? 0.5 + Math.random() * 0.9 : 1.6 + Math.random() * 3.6;
    }
    aim.gazeX += glanceX;
    aim.gazeY += glanceY;
  };

  const blinkStep = (seconds: number) => {
    if (blinkAt >= 0) {
      blinkAt += seconds / 0.17;
      if (blinkAt >= 1) {
        blinkAt = -1;
        blink = 0;
        // Now and then a double blink.
        blinkIn = Math.random() < 0.2 ? 0.14 : 2.2 + Math.random() * 4.2;
      } else blink = blinkAt < 0.38 ? smooth(0, 0.38, blinkAt) : 1 - smooth(0.38, 1, blinkAt);
      return;
    }
    if (!blinking || state === 'sleeping' || state === 'happy' || state === 'typing' || joy) return;
    blinkIn -= seconds;
    if (blinkIn <= 0) blinkAt = 0;
  };

  const physics = (seconds: number) => {
    if (windup > 0) {
      // Gathers itself, then goes.
      windup -= seconds;
      aim.stretch -= 0.17;
      if (windup <= 0) {
        liftSpeed = JUMP * power;
        speed.stretch += 3 * power;
        lift = 0.001;
      }
    }
    if (lift > 0) {
      liftSpeed -= GRAVITY * seconds;
      lift += liftSpeed * seconds;
      // The ears flatten on the way up and fly on the way down.
      speed.earUp -= liftSpeed * 0.3 * seconds;
      aim.stretch += liftSpeed * 0.0006;
      if (lift <= 0) {
        lift = 0;
        speed.stretch -= Math.abs(liftSpeed) * 0.021;
        jiggle = 1;
        liftSpeed = 0;
        if (nextHop) {
          const again = nextHop;
          nextHop = 0;
          launch(again);
        }
      }
    }
    jiggle *= Math.exp(-seconds * 3.4);
    kick *= Math.exp(-seconds * 3);
  };

  const springs = (seconds: number) => {
    const steps = Math.max(1, Math.ceil(seconds / 0.017));
    const h = seconds / steps;
    for (let step = 0; step < steps; step++) {
      for (const key of KEYS) {
        const [stiffness, damping] = SPRINGS[key];
        speed[key] += (stiffness * (aim[key] - pose[key]) - damping * speed[key]) * h;
        pose[key] += speed[key] * h;
      }
      const goal = state === 'typing' ? 1 : 0;
      meltSpeed += (MELT_K * (goal - melt) - MELT_C * meltSpeed) * h;
      melt = clamp(melt + meltSpeed * h, 0, 1);
    }
  };

  const tick = (dt: number) => {
    const seconds = dt / 60;
    time += seconds;
    const level = voice();
    drawn += (level - drawn) * (1 - Math.exp(-dt * (level > drawn ? 0.42 : 0.15)));
    compose();
    lookAround(seconds);
    blinkStep(seconds);
    physics(seconds);
    if (expression() === LOOKS.happy && !lift) aim.lean += Math.sin(time * 3.1) * 0.045;
    springs(seconds);
    phase += seconds * pose.tempo * Math.PI * 2;
    spin += seconds * pose.spin;
    // Parted (or whole again): the goo cools, so nothing is filtered at rest.
    if (hot && Math.abs((state === 'typing' ? 1 : 0) - melt) < 0.015) {
      hot = false;
      goo.cool(0, 0.2);
    }
    draw();
  };

  /** Jump straight to the state (reduced motion, or nothing on screen to ease). */
  const settle = () => {
    drawn = target;
    blink = 0;
    blinkAt = -1;
    compose();
    Object.assign(pose, aim);
    for (const key of KEYS) speed[key] = 0;
    melt = state === 'typing' ? 1 : 0;
    meltSpeed = 0;
    lift = 0;
    liftSpeed = 0;
    windup = 0;
    nextHop = 0;
    jiggle = 0;
    kick = 0;
    if (hot || goo.active) {
      hot = false;
      goo.off();
    }
  };

  // ── The loop: on while it is on screen and the page is visible.
  let onScreen = true;
  let stopTick: (() => void) | null = null;
  const wanted = () => !scope.disposed && onScreen && !still && document.visibilityState !== 'hidden';
  const sync = () => {
    if (wanted()) stopTick ??= subscribe(tick);
    else if (stopTick) {
      stopTick();
      stopTick = null;
    }
  };
  /** After a change: the loop picks it up, or (asleep) it is drawn at once. */
  const refresh = () => {
    sync();
    if (!stopTick) {
      settle();
      draw();
    }
  };
  scope.add(() => {
    stopTick?.();
    stopTick = null;
  });
  if (typeof IntersectionObserver === 'function') {
    scope.observe(
      new IntersectionObserver(
        ([entry]) => {
          onScreen = Boolean(entry?.isIntersecting);
          sync();
        },
        { rootMargin: '100px' },
      ),
    ).observe(root);
  }
  scope.on(document, 'visibilitychange', sync);

  // ── The pointer: bound only while it can be followed.
  const syncFollow = () => {
    const can = follow && !still;
    if (can && !releasePointer) {
      releasePointer = bindPointer();
      age = Infinity;
    } else if (!can && releasePointer) {
      releasePointer();
      releasePointer = null;
    }
  };
  syncFollow();
  scope.add(() => {
    releasePointer?.();
    releasePointer = null;
  });
  scope.on(window, 'pointermove', (event) => {
    touch = (event as PointerEvent).pointerType === 'touch';
  }, { passive: true });
  const stale = () => {
    age = Infinity;
  };
  scope.on(window, 'scroll', stale, { passive: true, capture: true });
  scope.on(window, 'resize', stale, { passive: true });
  if (typeof ResizeObserver === 'function') {
    scope.observe(
      new ResizeObserver(() => {
        measure();
        stale();
      }),
    ).observe(root);
  }

  if (motionQuery) {
    scope.on(motionQuery as unknown as EventTarget, 'change', () => {
      still = motionQuery.matches;
      syncFollow();
      refresh();
    });
  }

  const emit = (type: string, detail: unknown) => root.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));

  const setState = (next: AiMascotState) => {
    if (!AI_MASCOT_STATES.includes(next) || next === state) return;
    const previous = state;
    state = next;
    root.setAttribute('data-mk-state', next);
    applyRole();
    // Crossing into or out of the dots: the goo warms and the same spring carries on from here.
    if ((next === 'typing' || previous === 'typing') && !still && stopTick) {
      hot = true;
      goo.warm(0.14);
    }
    if (next === 'happy') {
      launch(1);
      nextHop = 0.62;
    }
    if (next === 'error') shake(rig, Math.max(2, px * 0.045));
    refresh();
    emit('mk:state', { state: next, previous });
    onStateChange?.(next, previous);
  };

  const setLevel = (level: number) => {
    target = clamp(finite(Number(level), 0), 0, 1);
    fedAt = time;
    if (!stopTick) refresh();
  };

  const poke = () => {
    if (scope.disposed) return;
    press(stage);
    if (state === 'typing') kick = 0.8;
    else {
      joy = true;
      if (joyTimer !== null) clearTimeout(joyTimer);
      joyTimer = setTimeout(() => {
        joy = false;
        joyTimer = null;
        if (!stopTick) refresh();
      }, 1100);
      launch(0.72);
    }
    if (!stopTick) refresh();
    emit('mk:poke', { state });
    onPoke?.();
  };
  scope.add(() => {
    if (joyTimer !== null) clearTimeout(joyTimer);
    joyTimer = null;
  });

  // ── Input: only a button reacts.
  const release = () => {
    if (!held) return;
    held = false;
    if (!stopTick) refresh();
  };
  scope.on(root, 'pointerdown', (event) => {
    if (!interactive || (event as PointerEvent).button !== 0) return;
    held = true;
    if (!stopTick) refresh();
  });
  scope.on(window, 'pointerup', release);
  scope.on(window, 'pointercancel', release);
  scope.on(root, 'pointerenter', (event) => {
    hovered = interactive && (event as PointerEvent).pointerType !== 'touch';
  });
  scope.on(root, 'pointerleave', () => {
    hovered = false;
  });
  scope.on(root, 'click', () => {
    if (interactive) poke();
  });
  scope.on(root, 'keydown', (event) => {
    const { key, repeat } = event as KeyboardEvent;
    if (!interactive || event.target !== root || (key !== 'Enter' && key !== ' ')) return;
    event.preventDefault();
    if (!repeat) poke();
  });

  const set = (next: AiMascotOptions) => {
    if ('size' in next) applySize(next.size);
    if ('colors' in next) applyColors(next.colors);
    if ('interactive' in next) interactive = Boolean(next.interactive);
    if ('follow' in next) {
      follow = next.follow !== false;
      syncFollow();
    }
    if ('blink' in next) blinking = next.blink !== false;
    if ('labels' in next) labels = next.labels ?? {};
    if ('onPoke' in next) onPoke = next.onPoke;
    if ('onStateChange' in next) onStateChange = next.onStateChange;
    if (next.level !== undefined) setLevel(next.level);
    applyRole();
    if (next.state !== undefined) setState(next.state);
    if (!stopTick) refresh();
  };

  // First paint, then the entrance.
  sync();
  settle();
  draw();
  scope.attr(root, 'data-mk-ready', '');
  blurIn(stage, { from: 'pop' });

  return {
    setState,
    get state() {
      return state;
    },
    setLevel,
    get level() {
      return target;
    },
    poke,
    set,
    destroy: () => scope.dispose(),
  };
}
