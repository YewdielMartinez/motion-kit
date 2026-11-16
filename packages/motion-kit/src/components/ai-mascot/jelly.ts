import { gsap, registerMotion } from '../../core/gsap';
import { subscribe } from '../../core/loop';
import { bindPointer, pointer } from '../../core/pointer';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce } from '../../core/types';
import { blurIn, press, shake } from '../../motion/micro';
import { createGoo } from '../blob-nav/goo';
import { AI_MASCOT_STATES, LABELS, clamp, finite, type AiMascotInstance, type AiMascotOptions, type AiMascotState } from './types';

/*
 * The jelly character of AiMascot: a living piece of gelatin that reads as an AI presence.
 *
 * Body. The outline is a ring of 32 points, each a spring tied to its two neighbours and to a rest shape.
 * Anything that moves the jelly (a hop, a landing, a poke at a given spot, a change of mood) injects velocity
 * into the ring, and the wobble then travels around the body as a wave, with overshoot, the way gelatin
 * does. The ring keeps its area (a dent in one place swells another). On top of that the whole body is one
 * matrix (squash and stretch about its base, lean, hop) driven by springs, like the blob's.
 *
 * Inside (all clipped to the body): colour that flows (the fill gradient turns and three soft volumes of
 * light drift), a core that glows with the state and the voice, motes that drift upward at rest, orbit the
 * core when it thinks and swell with the voice, rings of sound that go out (speaking) or come in
 * (listening), a highlight that slides as the body tilts, a rim, and light bouncing up from the base.
 * The face is on its own plane inside the gel: it lags behind the body when it hops and moves more than the
 * light behind it, which is what gives it depth. Sparkles leave the body when it is happy or poked.
 *
 * Typing melts the body into three jelly beads through the goo of components/blob-nav/goo.ts, only while
 * it melts: at rest nothing is filtered.
 *
 * Cost: one subscription to the kit's shared ticker, only while it is near the viewport and the page is
 * visible; attributes and transforms only, no per-frame filter and no layout read. Reduced motion: no loop;
 * every state is a still pose that is still told apart.
 */

/** A target pose. Units are those of the 120-wide viewBox, except where noted. */
interface Look {
  /** Vertical stretch; negative squashes, keeping the volume. */
  stretch: number;
  swell: number;
  /** Horizontal shear: the top goes this far per unit of height. */
  lean: number;
  /** How much taller (+) or flatter (−) the dome is, as a fraction. */
  crown: number;
  /** How much wider the base spreads, as a fraction. */
  flare: number;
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
  /** The glow of the core inside, 0…1.5. */
  core: number;
  /** Turns per second of the colour flowing inside. */
  flow: number;
  /** 0 motes drift upward, 1 they orbit the core. */
  swirl: number;
  /** How visible the drifting motes are. */
  rise: number;
  /** Rings of sound. */
  ring: number;
  /** The highlight's strength. */
  shine: number;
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
  crown: 0,
  flare: 0,
  eyeW: 4.5,
  eyeTop: 8.2,
  eyeBot: 8.2,
  eyeTilt: 0,
  eyeY: 0,
  mouthW: 3.4,
  mouthTop: -1,
  mouthBot: 2.3,
  mouthX: 0,
  cheek: 0.55,
  brow: 0,
  gazeX: 0,
  gazeY: 0,
  core: 0.6,
  flow: 0.05,
  swirl: 0,
  rise: 0.7,
  ring: 0,
  shine: 0.85,
  alert: 0,
  dim: 0,
  glow: 0.7,
  breath: 0.02,
  tempo: 0.22,
};

const LOOKS: Record<AiMascotState, Look> = {
  idle: REST,
  // Leans in: taller, eyes wide, the mouth a small "o", rings of sound arriving.
  listening: { ...REST, stretch: 0.05, swell: 1.03, crown: 0.05, eyeW: 5.1, eyeTop: 10, eyeBot: 9.4, eyeY: -0.6, mouthW: 1.9, mouthTop: 0.9, mouthBot: 1.9, cheek: 0.7, core: 0.85, flow: 0.08, rise: 0.9, ring: 0.7, glow: 0.95, breath: 0.012, tempo: 0.3 },
  // Eyes up and away, a raised brow; the core burns bright and the motes orbit it.
  thinking: { ...REST, stretch: 0.02, crown: 0.02, eyeW: 4.2, eyeTop: 7.4, eyeBot: 6.2, eyeY: -1.6, mouthW: 1.7, mouthTop: 1.2, mouthBot: 1.4, mouthX: 3.6, cheek: 0.35, brow: 0.7, gazeY: -0.9, core: 1.05, flow: 0.34, swirl: 1, rise: 0, glow: 1, breath: 0.012, tempo: 0.2 },
  typing: { ...REST, core: 0.7, flow: 0.18, glow: 0.85 },
  speaking: { ...REST, stretch: 0.01, swell: 1.015, crown: 0.02, eyeTop: 7.8, eyeBot: 7.6, mouthW: 3.6, mouthTop: 0.3, mouthBot: 1.5, cheek: 0.7, core: 0.95, flow: 0.1, ring: 0.8, rise: 0.8, glow: 0.95, breath: 0.008, tempo: 0.3 },
  // Eyes curved up, an open smile, full blush, the core at its brightest.
  happy: { ...REST, stretch: 0.03, swell: 1.04, crown: 0.04, flare: 0.02, eyeW: 6, eyeTop: 5.8, eyeBot: -3.4, mouthW: 5.6, mouthTop: -0.8, mouthBot: 6.4, cheek: 1, core: 1, flow: 0.16, rise: 1, glow: 1.15, shine: 1, breath: 0.014, tempo: 0.42 },
  // Slanted eyes under worried brows, a frown, the error tint; the core gutters.
  error: { ...REST, stretch: -0.04, swell: 0.985, crown: -0.04, flare: 0.03, eyeW: 4.6, eyeTop: 5.4, eyeBot: 7.4, eyeTilt: 15, eyeY: 0.7, mouthW: 3.4, mouthTop: 2.1, mouthBot: -1, cheek: 0.12, brow: 1, gazeY: 0.2, core: 0.35, flow: 0.01, rise: 0.2, alert: 0.58, glow: 0.45, shine: 0.55, breath: 0.012, tempo: 0.5 },
  // Settles flat, lids down, dimmed; slow, deep breaths.
  sleeping: { ...REST, stretch: -0.12, swell: 1.05, crown: -0.12, flare: 0.07, eyeW: 5.2, eyeTop: -1.8, eyeBot: 3.4, mouthW: 1.7, mouthTop: 1, mouthBot: 1.3, cheek: 0.4, core: 0.2, flow: 0.012, rise: 0.25, dim: 0.22, glow: 0.26, shine: 0.45, breath: 0.04, tempo: 0.12 },
};

const KEYS = Object.keys(REST) as Array<keyof Look>;

/** [stiffness, damping] of each part: a jelly body, a quick face, slow light. */
const JELLY: readonly [number, number] = [230, 12];
const BODY: readonly [number, number] = [160, 14];
const FACE: readonly [number, number] = [420, 34];
const LIPS: readonly [number, number] = [520, 42];
const EYES: readonly [number, number] = [210, 25];
const LIGHT: readonly [number, number] = [60, 14];
const SPRINGS: Record<keyof Look, readonly [number, number]> = {
  stretch: JELLY,
  swell: BODY,
  lean: BODY,
  crown: BODY,
  flare: BODY,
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
  core: LIGHT,
  flow: LIGHT,
  swirl: LIGHT,
  rise: LIGHT,
  ring: LIGHT,
  shine: LIGHT,
  alert: LIGHT,
  dim: LIGHT,
  glow: LIGHT,
  breath: LIGHT,
  tempo: LIGHT,
};

// The drawing (viewBox 0 0 120 120).
const CX = 60;
const CY = 69;
const GROUND = 100;
const CORE_Y = 63;
const EYE_X = 16.5;
const EYE_Y = 67;
const MOUTH_Y = 79.5;

// The ring that is the outline.
const POINTS = 32;
const RING_K = 300;
const RING_C = 3.4;
const RING_S = 900;
const RING_LIMIT = 11;

// The dots of `typing`.
const DOT_R = 11.5;
const DOT_GAP = 30;
const DOT_Y = 70;
const DOT_ARC = 6;
const DOT_HOP = 15;
const DOT_RATE = 1.15;

// A hop, in units per second.
const JUMP = 190;
const GRAVITY = 1100;
const WINDUP = 0.1;
// `melt` is a critically damped spring.
const MELT_K = 72;
const MELT_C = 2 * Math.sqrt(MELT_K);

const MOTES = 8;
const SPARKS = 8;
const RINGS = 3;
const TAU = Math.PI * 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const n2 = (value: number) => (Math.round(value * 100) / 100).toString();
const n3 = (value: number) => (Math.round(value * 1000) / 1000).toString();
const fract = (value: number) => value - Math.floor(value);

/** The resting body, sampled once: a dome, round above and flat on its base, a touch narrower at the crown. */
const HULL = /*#__PURE__*/ (() => {
  const angle = new Float64Array(POINTS);
  const cos = new Float64Array(POINTS);
  const sin = new Float64Array(POINTS);
  const radius = new Float64Array(POINTS);
  const top = new Float64Array(POINTS);
  const base = new Float64Array(POINTS);
  for (let i = 0; i < POINTS; i++) {
    const a = -Math.PI + (i / POINTS) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const power = s < 0 ? 2.25 : 3.1;
    const half = s < 0 ? 40 : 31;
    const taper = s < 0 ? 1 - 0.07 * Math.pow(-s, 1.6) : 1;
    angle[i] = a;
    cos[i] = c;
    sin[i] = s;
    radius[i] = (taper * 1) / Math.pow(Math.pow(Math.abs(c) / 43, power) + Math.pow(Math.abs(s) / half, power), 1 / power);
    top[i] = s < 0 ? Math.pow(-s, 1.4) : 0;
    base[i] = s > 0 ? Math.pow(s, 1.2) : 0;
  }
  return { angle, cos, sin, radius, top, base };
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
        <path id="${id}-base" data-mk-part="base"></path>
        <clipPath id="${id}-clip"><path data-mk-part="contour"></path></clipPath>
        <linearGradient id="${id}-fill" data-mk-part="fill" gradientUnits="userSpaceOnUse" x1="22" y1="30" x2="98" y2="104">
          <stop offset="0" style="stop-color:var(--mk-ai-mascot-c1)"></stop>
          <stop offset="0.52" style="stop-color:var(--mk-ai-mascot-c2)"></stop>
          <stop offset="1" style="stop-color:var(--mk-ai-mascot-c3)"></stop>
        </linearGradient>
        ${[1, 2, 3]
          .map(
            (n) => `<radialGradient id="${id}-vol${n}">
          <stop offset="0" style="stop-color:var(--mk-ai-mascot-vol${n})" stop-opacity="0.92"></stop>
          <stop offset="0.55" style="stop-color:var(--mk-ai-mascot-vol${n})" stop-opacity="0.42"></stop>
          <stop offset="1" style="stop-color:var(--mk-ai-mascot-vol${n})" stop-opacity="0"></stop>
        </radialGradient>`,
          )
          .join('')}
        <radialGradient id="${id}-core">
          <stop offset="0" style="stop-color:var(--mk-ai-mascot-core)" stop-opacity="1"></stop>
          <stop offset="0.3" style="stop-color:var(--mk-ai-mascot-core)" stop-opacity="0.42"></stop>
          <stop offset="0.65" style="stop-color:var(--mk-ai-mascot-core)" stop-opacity="0.12"></stop>
          <stop offset="1" style="stop-color:var(--mk-ai-mascot-core)" stop-opacity="0"></stop>
        </radialGradient>
        <radialGradient id="${id}-soft"><stop offset="0" stop-color="#fff" stop-opacity="0.95"></stop><stop offset="1" stop-color="#fff" stop-opacity="0"></stop></radialGradient>
        <radialGradient id="${id}-blush"><stop offset="0" style="stop-color:var(--mk-ai-mascot-cheek)" stop-opacity="0.85"></stop><stop offset="1" style="stop-color:var(--mk-ai-mascot-cheek)" stop-opacity="0"></stop></radialGradient>
        <radialGradient id="${id}-depth" gradientUnits="userSpaceOnUse" cx="52" cy="50" r="62">
          <stop offset="0.5" style="stop-color:var(--mk-ai-mascot-depth)" stop-opacity="0"></stop>
          <stop offset="1" style="stop-color:var(--mk-ai-mascot-depth)" stop-opacity="0.7"></stop>
        </radialGradient>
        <radialGradient id="${id}-under"><stop offset="0" style="stop-color:var(--mk-ai-mascot-lit)" stop-opacity="0.85"></stop><stop offset="1" style="stop-color:var(--mk-ai-mascot-lit)" stop-opacity="0"></stop></radialGradient>
        ${[1, 2, 3]
          .map(
            (n) => `<radialGradient id="${id}-dot${n}" cx="0.36" cy="0.28" r="0.86">
          <stop offset="0" style="stop-color:color-mix(in srgb, var(--mk-ai-mascot-c${n}) 52%, #fff)"></stop>
          <stop offset="0.6" style="stop-color:var(--mk-ai-mascot-c${n})"></stop>
          <stop offset="1" style="stop-color:color-mix(in srgb, var(--mk-ai-mascot-c${n}) 72%, var(--mk-ai-mascot-depth))"></stop>
        </radialGradient>`,
          )
          .join('')}
      </defs>
      <ellipse data-mk-part="dot" fill="url(#${id}-dot1)" rx="0" ry="0"></ellipse>
      <ellipse data-mk-part="dot" fill="url(#${id}-dot2)" rx="0" ry="0"></ellipse>
      <ellipse data-mk-part="dot" fill="url(#${id}-dot3)" rx="0" ry="0"></ellipse>
      <g data-mk-part="body">
        <use href="#${id}-base" fill="url(#${id}-fill)"></use>
        <g clip-path="url(#${id}-clip)">
          <g data-mk-part="volumes">
            <ellipse data-mk-part="volume" fill="url(#${id}-vol1)"></ellipse>
            <ellipse data-mk-part="volume" fill="url(#${id}-vol2)"></ellipse>
            <ellipse data-mk-part="volume" fill="url(#${id}-vol3)"></ellipse>
          </g>
          <circle data-mk-part="core" fill="url(#${id}-core)"></circle>
          <ellipse data-mk-part="orbit" fill="none"></ellipse>
          <ellipse data-mk-part="orbit" fill="none"></ellipse>
          ${Array.from({ length: RINGS }, () => '<ellipse data-mk-part="sound" fill="none"></ellipse>').join('')}
          ${Array.from({ length: MOTES }, () => '<circle data-mk-part="mote"></circle>').join('')}
          <ellipse cx="60" cy="97" rx="34" ry="12" fill="url(#${id}-under)" opacity="0.62"></ellipse>
          <circle cx="60" cy="60" r="72" fill="url(#${id}-depth)"></circle>
          <rect data-mk-part="alert" width="120" height="120" opacity="0"></rect>
          <rect data-mk-part="dim" width="120" height="120" opacity="0"></rect>
          <g data-mk-part="shine">
            <ellipse cx="40" cy="45" rx="15" ry="6.2" transform="rotate(-34 40 45)" fill="url(#${id}-soft)"></ellipse>
            <circle cx="29" cy="59" r="2.6" fill="#fff" opacity="0.8"></circle>
            <path d="M93 72Q92 88 78 95" fill="none" stroke="#fff" stroke-opacity="0.3" stroke-width="2.6" stroke-linecap="round"></path>
          </g>
          <use href="#${id}-base" fill="none" stroke="#fff" stroke-opacity="0.07" stroke-width="13"></use>
          <use href="#${id}-base" fill="none" stroke="#fff" stroke-opacity="0.12" stroke-width="6"></use>
          <use href="#${id}-base" fill="none" stroke="#fff" stroke-opacity="0.34" stroke-width="1.8"></use>
        </g>
      </g>
    </svg>
  </span>
  <svg data-mk-part="face" viewBox="0 0 120 120" focusable="false">
    <ellipse data-mk-part="bead" cx="0" cy="0" rx="0" ry="0" fill="#fff"></ellipse>
    <ellipse data-mk-part="bead" cx="0" cy="0" rx="0" ry="0" fill="#fff"></ellipse>
    <ellipse data-mk-part="bead" cx="0" cy="0" rx="0" ry="0" fill="#fff"></ellipse>
    <g data-mk-part="features">
      <ellipse data-mk-part="blush" cx="${CX - 27}" cy="77" rx="7.6" ry="4.6" fill="url(#${id}-blush)"></ellipse>
      <ellipse data-mk-part="blush" cx="${CX + 27}" cy="77" rx="7.6" ry="4.6" fill="url(#${id}-blush)"></ellipse>
      <path data-mk-part="brow"></path>
      <path data-mk-part="brow"></path>
      <path data-mk-part="eye"></path>
      <path data-mk-part="eye"></path>
      <ellipse data-mk-part="gem"></ellipse>
      <ellipse data-mk-part="gem"></ellipse>
      <circle data-mk-part="spark" r="2.1"></circle>
      <circle data-mk-part="spark" r="1"></circle>
      <circle data-mk-part="spark" r="2.1"></circle>
      <circle data-mk-part="spark" r="1"></circle>
      <path data-mk-part="mouth"></path>
    </g>
    <path data-mk-part="zed" d="M0 0h5.6L0 6.6h5.6" opacity="0"></path>
    <path data-mk-part="zed" d="M0 0h5.6L0 6.6h5.6" opacity="0"></path>
    ${Array.from({ length: SPARKS }, (_, i) => `<path data-mk-part="star" data-tone="${(i % 4) + 1}" d="M0-1C.12-.32.32-.12 1 0C.32.12.12.32 0 1C-.12.32-.32.12-1 0C-.32-.12-.12-.32 0-1Z" opacity="0"></path>`).join('')}
  </svg>
</span>`;

let sequence = 0;

export function createJelly(root: HTMLElement | null, options: AiMascotOptions = {}): AiMascotInstance {
  if (!root) {
    warnOnce('ai-mascot: missing root');
    return inert<AiMascotInstance>({ setState() {}, state: 'idle' as AiMascotState, setLevel() {}, level: 0, poke() {}, set() {}, character: 'jelly' });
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
  // How much it jiggles, how bright it glows, how fast it lives.
  let wobble = clamp(finite(options.wobble, 1), 0, 2);
  let glowGain = clamp(finite(options.glow, 1), 0, 2);
  let tempo = clamp(finite(options.speed, 1), 0.25, 3);

  // ── Markup: everything lives in one wrapper the instance adds and removes.
  const stage = document.createElement('span');
  stage.dataset.mkPart = 'stage';
  stage.setAttribute('aria-hidden', 'true');
  const id = `mk-jelly-${++sequence}`;
  stage.innerHTML = markup(id);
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
  const base = part<SVGElement>('base');
  const contour = part<SVGElement>('contour');
  const volumes = parts<SVGElement>('volume');
  const volumeGroup = part<SVGElement>('volumes');
  const core = part<SVGElement>('core');
  const orbits = parts<SVGElement>('orbit');
  const sounds = parts<SVGElement>('sound');
  const motes = parts<SVGElement>('mote');
  const shine = part<SVGElement>('shine');
  const alert = part<SVGElement>('alert');
  const dim = part<SVGElement>('dim');
  const features = part<SVGElement>('features');
  const dots = parts<SVGElement>('dot');
  const beads = parts<SVGElement>('bead');
  const eyes = parts<SVGElement>('eye');
  const gems = parts<SVGElement>('gem');
  const brows = parts<SVGElement>('brow');
  const sparks = parts<SVGElement>('spark');
  const cheeks = parts<SVGElement>('blush');
  const mouth = part<SVGElement>('mouth');
  const zeds = parts<SVGElement>('zed');
  const stars = parts<SVGElement>('star');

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
  let flowT = Math.random() * 6;
  // The ring of the outline.
  const u = new Float64Array(POINTS);
  const uSpeed = new Float64Array(POINTS);
  const press_ = new Float64Array(POINTS);
  let pressed = 0;
  let pressedSpeed = 0;
  let pressAt = 0;
  // A hop.
  let lift = 0;
  let liftSpeed = 0;
  let windup = 0;
  let power = 0;
  let nextHop = 0;
  // The face's own plane, lagging the body.
  let faceY = 0;
  let faceYSpeed = 0;
  let faceX = 0;
  let faceXSpeed = 0;
  // The highlight slides against the body.
  let slideX = 0;
  let slideXSpeed = 0;
  // Dots asked to jump higher by a poke.
  let kick = 0;
  // Idle jiggle.
  let nudgeIn = 1 + Math.random() * 2;
  // Blinks and glances.
  let blinkIn = 0.8 + Math.random() * 2.4;
  let blinkAt = -1;
  let blink = 0;
  let glanceIn = 1.5 + Math.random() * 3;
  let glanceX = 0;
  let glanceY = 0;
  let glancing = false;
  // Sparkles that leave the body.
  const spark = Array.from({ length: SPARKS }, () => ({ life: 1, x: 0, y: 0, vx: 0, vy: 0, size: 3, spin: 0, turn: 0, span: 1 }));
  let sparkling = false;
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

  // ── The ring: a wave travels through it.
  const wrap = (i: number) => (i + POINTS) % POINTS;
  /** A dent (or a bulge, with a negative strength) around an angle, in units per second. */
  const dent = (angle: number, strength: number, width = 2.3) => {
    if (still || !wobble) return;
    const centre = ((angle + Math.PI) / TAU) * POINTS;
    for (let i = 0; i < POINTS; i++) {
      let d = Math.abs(i - centre);
      if (d > POINTS / 2) d = POINTS - d;
      uSpeed[i]! -= strength * wobble * Math.exp(-((d / width) * (d / width)));
    }
  };
  /** Push top and bottom apart (positive: the base swells, the crown sinks) or together. */
  const drive = (strength: number) => {
    if (still || !wobble) return;
    for (let i = 0; i < POINTS; i++) uSpeed[i]! += strength * wobble * HULL.sin[i]!;
  };
  /** A standing wobble of the whole body (two lobes by default). */
  const ripple = (strength: number, lobes = 2) => {
    if (still || !wobble) return;
    const turn = Math.random() * TAU;
    for (let i = 0; i < POINTS; i++) uSpeed[i]! += strength * wobble * Math.cos(lobes * HULL.angle[i]! + turn);
  };
  const stepRing = (h: number) => {
    const press_force = pressed * 320;
    let sum = 0;
    for (let i = 0; i < POINTS; i++) {
      const left = u[wrap(i - 1)]!;
      const right = u[wrap(i + 1)]!;
      uSpeed[i]! += (-RING_K * u[i]! - RING_C * uSpeed[i]! + RING_S * (left + right - 2 * u[i]!) - press_[i]! * press_force) * h;
    }
    for (let i = 0; i < POINTS; i++) {
      u[i] = clamp(u[i]! + uSpeed[i]! * h, -RING_LIMIT, RING_LIMIT);
      sum += u[i]!;
    }
    // A jelly keeps its volume: what sinks in one place swells in another.
    const mean = sum / POINTS;
    for (let i = 0; i < POINTS; i++) u[i]! -= mean;
  };
  /** Where a finger is pressing, as a bump on the ring. */
  const pressSpot = (angle: number) => {
    const centre = ((angle + Math.PI) / TAU) * POINTS;
    for (let i = 0; i < POINTS; i++) {
      let d = Math.abs(i - centre);
      if (d > POINTS / 2) d = POINTS - d;
      press_[i] = Math.exp(-((d / 2.6) * (d / 2.6)));
    }
  };
  pressSpot(-Math.PI / 2);

  /** The pose this frame wants: the state's look plus level and touch. */
  const compose = () => {
    const look = expression();
    Object.assign(aim, look);
    if (look === LOOKS.speaking) {
      // Squash and stretch on the syllables; the mouth opens, the core burns with the voice.
      aim.stretch += (drawn - 0.3) * 0.17;
      aim.swell += drawn * 0.025;
      aim.mouthW += drawn * 1.3;
      aim.mouthTop += drawn * 3.2;
      aim.mouthBot += drawn * 5.6;
      aim.eyeTop -= drawn * 0.9;
      aim.core += drawn * 0.7;
      aim.glow += drawn * 0.3;
      aim.ring += drawn * 0.5;
    } else if (look === LOOKS.listening) {
      aim.swell += drawn * 0.05;
      aim.stretch += drawn * 0.03;
      aim.eyeTop += drawn * 0.9;
      aim.core += drawn * 0.7;
      aim.glow += drawn * 0.35;
      aim.ring += drawn * 0.5;
    }
    if (hovered) {
      aim.stretch += 0.018;
      aim.eyeTop *= 1.07;
      aim.eyeBot *= 1.07;
      aim.shine += 0.1;
    }
    if (held) {
      aim.stretch -= 0.12;
      aim.swell += 0.03;
      aim.eyeTop *= 0.72;
      aim.eyeBot *= 0.72;
    }
  };

    /** Everything is drawn from the pose; nothing is measured. */
  const draw = () => {
    const t = still ? 2.4 : time;
    const shrink = smooth(0.02, 0.8, melt);
    const spread = smooth(0.1, 1, melt);
    const solid = 1 - shrink;

    // The body's matrix: squash about the ground, lean about the ground, hop.
    const wave = still ? 0 : Math.sin(phase) * pose.breath;
    const stretch = pose.stretch + wave;
    const sx = lerp(1, pose.swell * (1 - stretch * 0.62), solid);
    const sy = lerp(1, pose.swell * (1 + stretch), solid);
    const shear = (pose.lean + pose.gazeX * 0.03) * solid;
    const up = lift * solid;
    const e = CX * (1 - sx) + shear * GROUND;
    const f = GROUND * (1 - sy) - up;
    const matrix = `matrix(${n3(sx)} 0 ${n3(-shear)} ${n3(sy)} ${n2(e)} ${n2(f)})`;
    put(body, 'transform', matrix);

    // The outline: the ring of springs on the dome, a voice ripple, the shiver of an error, and the melt.
    const { angle, cos, sin, radius, top, base: floor } = HULL;
    const kin = still ? 0 : drawn * (pose.ring > 0.3 ? 1.5 : 0.5) + pose.alert * 0.8;
    const toward = DOT_R * 0.62;
    const middleY = lerp(CY, DOT_Y - DOT_ARC, shrink);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < POINTS; i++) {
      const a = angle[i]!;
      let r = radius[i]! * (1 + pose.crown * top[i]!) + u[i]!;
      if (kin) r += kin * (pose.alert > 0.1 ? Math.sin(7 * a + t * 41) : Math.sin(5 * a - t * 8));
      r = lerp(r, toward, shrink);
      xs.push(CX + cos[i]! * r * (1 + pose.flare * floor[i]!));
      ys.push(middleY + sin[i]! * r);
    }
    // A closed Catmull-Rom through the samples.
    let d = `M${n2(xs[0]!)} ${n2(ys[0]!)}`;
    for (let i = 0; i < POINTS; i++) {
      const p0 = wrap(i - 1);
      const p2 = wrap(i + 1);
      const p3 = wrap(i + 2);
      d += `C${n2(xs[i]! + (xs[p2]! - xs[p0]!) / 6)} ${n2(ys[i]! + (ys[p2]! - ys[p0]!) / 6)} ${n2(xs[p2]! - (xs[p3]! - xs[i]!) / 6)} ${n2(ys[p2]! - (ys[p3]! - ys[i]!) / 6)} ${n2(xs[p2]!)} ${n2(ys[p2]!)}`;
    }
    d += 'Z';
    put(base, 'd', d);
    put(contour, 'd', d);
    put(body, 'opacity', n3(1 - smooth(0.9, 0.99, melt)));

    // The dots: hidden under the body at 0, jelly beads in an arc at 1.
    dots.forEach((dot, i) => {
      const side = i - 1;
      const x = lerp(CX + side * 19, CX + side * DOT_GAP, spread);
      let y = lerp(CY - (side ? 3 : 0), DOT_Y - (side ? 0 : DOT_ARC), spread);
      let squash = 0;
      if (!still && spread > 0.01) {
        const p = fract(t * DOT_RATE - i * 0.17);
        const height = p < 0.6 ? Math.sin((p / 0.6) * Math.PI) : 0;
        y -= height * DOT_HOP * spread * (1 + kick);
        // Long while it flies fast, flat right after it lands.
        squash = p < 0.6 ? Math.abs(Math.cos((p / 0.6) * Math.PI)) * 0.14 * spread : -0.2 * Math.exp(-(p - 0.6) * 16) * spread;
      }
      const r = DOT_R * smooth(0, 0.3, melt);
      const rx = r * (1 - squash * 0.7);
      const ry = r * (1 + squash);
      put(dot, 'cx', n2(x));
      put(dot, 'cy', n2(y));
      put(dot, 'rx', n2(rx));
      put(dot, 'ry', n2(ry));
      // The bead's shine sits on top of the goo, so it stays sharp.
      const bead = beads[i]!;
      const shown = smooth(0.75, 1, melt);
      put(bead, 'cx', n2(x - rx * 0.34));
      put(bead, 'cy', n2(y - ry * 0.42));
      put(bead, 'rx', n2(rx * 0.3));
      put(bead, 'ry', n2(ry * 0.19));
      put(bead, 'opacity', n3(shown * 0.62));
    });

    // The light inside: the fill turns, three volumes of colour drift, the core glows.
    const flow = still ? 1.2 : flowT;
    put(fill, 'gradientTransform', `rotate(${n2(flow * 46)} ${CX} ${CY})`);
    const gx = pose.gazeX;
    const gy = pose.gazeY;
    // The light is deeper in the gel than the face, so it moves less.
    put(volumeGroup, 'transform', `translate(${n2(-gx * 1.1)} ${n2(-gy * 0.9)})`);
    volumes.forEach((volume, i) => {
      const k = flow * (0.9 + i * 0.37) + i * 2.1;
      const rx = 38 - i * 4;
      put(volume, 'cx', n2(CX + Math.cos(k) * (22 - i * 3)));
      put(volume, 'cy', n2(CY - 2 + Math.sin(k * 1.31) * (17 - i * 2)));
      put(volume, 'rx', n2(rx));
      put(volume, 'ry', n2(rx * 0.82));
      put(volume, 'opacity', n3(0.58 - i * 0.1 + pose.core * 0.08));
    });
    const flicker = pose.alert * (0.3 + 0.3 * Math.sin(t * 29) * Math.sin(t * 7.3));
    const pulse = still ? 0 : Math.sin(phase * 1.5) * 0.06;
    put(core, 'cx', n2(CX + gx * 1.4));
    put(core, 'cy', n2(CORE_Y + gy * 1.1));
    put(core, 'r', n2(18 + drawn * 9 + pose.core * 5 + pulse * 20));
    put(core, 'opacity', n3(clamp((pose.core * 0.5 + pulse) * (0.55 + 0.45 * glowGain) - flicker, 0, 1)));

    // Orbits: the thought's paths, and the motes that run along them.
    const swirl = smooth(0, 1, pose.swirl);
    orbits.forEach((orbit, i) => {
      put(orbit, 'cx', n2(CX + gx * 1.2));
      put(orbit, 'cy', n2(CORE_Y + gy));
      put(orbit, 'rx', n2(26 - i * 5));
      put(orbit, 'ry', n2(9 - i * 2));
      put(orbit, 'transform', `rotate(${n2((i ? 1 : -1) * 18 + Math.sin(t * 0.7 + i) * 5)} ${CX} ${CORE_Y})`);
      put(orbit, 'opacity', n3(swirl * (0.32 - i * 0.12)));
    });
    const faint = smooth(26, 54, px);
    motes.forEach((mote, j) => {
      const seed = j * 2.399;
      // At rest a mote rises through the gel and fades out near the top.
      const rise = fract(t * (0.04 + 0.012 * (j % 3)) + j / MOTES);
      const dx = CX + Math.sin(seed + t * 0.4) * (14 + 5 * (j % 3));
      const dy = GROUND - 8 - rise * 56;
      const dOpacity = Math.sin(rise * Math.PI) * pose.rise;
      const dr = 0.9 + 0.35 * (j % 3);
      // Thinking: it orbits the core on a tilted ellipse; behind the core it is small and dim.
      const a = (j / MOTES) * TAU + t * (1.5 + 0.13 * (j % 3));
      const radiusX = 14 + 6 * (j % 3);
      const ox = CX + Math.cos(a) * radiusX + gx * 1.2;
      const oy = CORE_Y + Math.sin(a) * radiusX * 0.36 + (j - 3.5) * 0.9;
      const near = (Math.sin(a) + 1) / 2;
      const oOpacity = 0.3 + 0.7 * near;
      const or = 0.9 + 1.2 * near;
      const voiceSwell = 1 + drawn * 0.7;
      put(mote, 'cx', n2(lerp(dx, ox, swirl)));
      put(mote, 'cy', n2(lerp(dy, oy, swirl)));
      put(mote, 'r', n2(lerp(dr, or, swirl) * voiceSwell));
      put(mote, 'opacity', n3(lerp(dOpacity, oOpacity, swirl) * faint));
    });

    // Sound: rings that go out from the core when it speaks, and come in when it listens.
    const inward = state === 'listening';
    sounds.forEach((ring, i) => {
      const p = fract(t * (0.62 + drawn * 0.7) + i / RINGS);
      const r = lerp(10, 50, inward ? 1 - p : p);
      const edge = Math.sin(p * Math.PI);
      put(ring, 'cx', n2(CX));
      put(ring, 'cy', n2(CORE_Y));
      put(ring, 'rx', n2(r));
      put(ring, 'ry', n2(r * 0.84));
      put(ring, 'opacity', n3(clamp(pose.ring, 0, 1) * edge * (0.34 + drawn * 0.5)));
    });

    // The highlight slides against the body as it tilts; it is a window, so it stays where the light is.
    const sheenX = clamp(-pose.lean * 26 - gx * 2.6 + slideX, -9, 9) + (still ? 0 : Math.sin(t * 0.35) * 1.6);
    const sheenY = -gy * 1.6 + (still ? 0 : Math.sin(t * 0.27) * 0.9) + up * -0.12;
    put(shine, 'transform', `translate(${n2(sheenX)} ${n2(sheenY)})`);
    put(shine, 'opacity', n3(clamp(pose.shine, 0, 1)));
    put(alert, 'opacity', n3(clamp(pose.alert, 0, 1)));
    put(dim, 'opacity', n3(clamp(pose.dim, 0, 1)));

    // The face: its own plane. It rides the body's matrix, lags the body, and moves more than the light behind it.
    const face = 1 - smooth(0, 0.34, melt);
    const close = Math.max(blink, smooth(0, 0.3, melt));
    const inset = lerp(1, 0.7, shrink);
    const lagY = faceY - lift;
    const lagX = faceX;
    put(features, 'transform', `translate(${n2(gx * 2.6 + lagX)} ${n2(gy * 1.9 + lagY * 0.55)}) ${matrix} translate(${n2(CX * (1 - inset))} ${n2(EYE_Y * (1 - inset))}) scale(${n3(inset)})`);
    put(features, 'opacity', n3(face));
    const width = pose.eyeW * optical;
    const topLid = pose.eyeTop * optical * (1 - close);
    const bottomLid = pose.eyeBot * optical * (1 - close);
    const open = smooth(3.2, 7, Math.min(topLid, bottomLid) + 1.6) * (1 - close);
    const eyeX = EYE_X + (optical - 1) * 4;
    const eyeY = EYE_Y + pose.eyeY + gy * 2.7;
    eyes.forEach((eye, i) => {
      const side = i ? 1 : -1;
      const x = CX + side * eyeX + gx * 3.4;
      put(eye, 'd', lens(x, eyeY, width, topLid, bottomLid));
      put(eye, 'transform', `rotate(${n2(side * pose.eyeTilt)} ${n2(x)} ${n2(eyeY)})`);
      // A gem of light low in the eye: it is what makes the eye look lit from inside.
      const gem = gems[i]!;
      put(gem, 'cx', n2(x + gx * 0.5));
      put(gem, 'cy', n2(eyeY + bottomLid * 0.42));
      put(gem, 'rx', n2(width * 0.62));
      put(gem, 'ry', n2(Math.max(0, bottomLid) * 0.3));
      put(gem, 'transform', `rotate(${n2(side * pose.eyeTilt)} ${n2(x)} ${n2(eyeY)})`);
      put(gem, 'opacity', n3(open * 0.9));
      const brow = brows[i]!;
      const rise = eyeY - Math.max(topLid, 3) - 5 - (side < 0 ? pose.brow * 2.4 : 0);
      put(brow, 'd', `M${n2(x - 5)} ${n2(rise)}L${n2(x + 5)} ${n2(rise)}`);
      put(brow, 'transform', `rotate(${n2(side * pose.eyeTilt * 1.4)} ${n2(x)} ${n2(rise)})`);
      put(brow, 'opacity', n3(pose.brow));
      const big = sparks[i * 2]!;
      const small = sparks[i * 2 + 1]!;
      put(big, 'cx', n2(x - 1.6 * optical + gx * 1.1));
      put(big, 'cy', n2(eyeY - topLid * 0.46 + gy * 0.8));
      put(big, 'opacity', n3(open));
      put(small, 'cx', n2(x + 1.9 * optical + gx * 0.7));
      put(small, 'cy', n2(eyeY + bottomLid * 0.18 + gy * 0.5));
      put(small, 'opacity', n3(open * 0.85));
    });
    put(mouth, 'd', lens(CX + pose.mouthX + gx * 2.2, MOUTH_Y + gy * 1.2, pose.mouthW, pose.mouthTop, pose.mouthBot));
    for (const cheek of cheeks) put(cheek, 'opacity', n3(pose.cheek * 0.9));

    // The halo and the light on the floor; both thin out while it is in the air.
    const air = clamp(up / 26, 0, 1);
    const halo = clamp(pose.glow * glowGain, 0, 1.4);
    glow.style.opacity = n3(clamp(halo, 0, 1));
    glow.style.transform = `translateY(${n2((-up / 120) * 100 * 0.4)}%) scale(${n3(1 + drawn * 0.12 + (still ? 0 : Math.sin(phase * 1.5) * 0.025) + Math.max(0, halo - 1) * 0.12)})`;
    shadow.style.opacity = n3(clamp(lerp(0.85, 0.32, air) * (0.55 + 0.45 * glowGain), 0, 1));
    shadow.style.transform = `scale(${n3(sx * (1 - air * 0.3))}, 1)`;

    // Sleeping: two small z float up.
    const asleep = smooth(0.05, 0.16, pose.dim) * (still || px < 44 ? 0 : 1);
    zeds.forEach((zed, i) => {
      const k = fract(t * 0.3 + i * 0.5);
      const scale = 0.62 + k * 0.62;
      put(zed, 'transform', `translate(${n2(96 + k * 6 + i * 2)} ${n2(40 - k * 26)}) scale(${n3(scale)})`);
      put(zed, 'opacity', n3(asleep * Math.sin(k * Math.PI)));
    });

    // Sparkles that left the body. Reduced motion: three still ones while it is happy.
    stars.forEach((star, i) => {
      const s = spark[i]!;
      if (still) {
        const joyful = (state === 'happy' || joy) && i < 4;
        const at = [
          [24, 36, 3.4],
          [97, 33, 4.4],
          [105, 62, 2.6],
          [16, 66, 2.4],
        ][i];
        put(star, 'opacity', joyful ? '0.95' : '0');
        if (joyful && at) put(star, 'transform', `translate(${at[0]} ${at[1]}) scale(${at[2]})`);
        return;
      }
      if (s.life >= 1) {
        if (star.getAttribute('opacity') !== '0') put(star, 'opacity', '0');
        return;
      }
      const k = s.life;
      const fade = Math.sin(clamp(k, 0, 1) * Math.PI) ** 0.6;
      put(star, 'transform', `translate(${n2(s.x)} ${n2(s.y)}) rotate(${n2(s.turn)}) scale(${n3(s.size * (0.4 + 0.9 * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5)) * (1 - k * 0.45))})`);
      put(star, 'opacity', n3(fade));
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

  /** A burst of sparkles from the crown of the body. */
  const burst = (count: number, strength = 1) => {
    if (still) return;
    let made = 0;
    for (const s of spark) {
      if (made >= count) break;
      if (s.life < 1) continue;
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.7;
      const v = (40 + Math.random() * 62) * strength;
      s.x = CX + Math.cos(a) * 18;
      s.y = CY - 14 + Math.sin(a) * 14 - lift * 0.3;
      s.vx = Math.cos(a) * v;
      s.vy = Math.sin(a) * v - 14;
      s.size = 2.4 + Math.random() * 2.8;
      s.spin = (Math.random() - 0.5) * 220;
      s.turn = Math.random() * 40;
      s.span = 0.9 + Math.random() * 0.6;
      s.life = 0;
      made++;
    }
    sparkling = sparkling || made > 0;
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
      aim.lean += clamp((dx / distance) * pull, -1, 1) * 0.035;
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
      aim.stretch -= 0.18;
      if (windup <= 0) {
        liftSpeed = JUMP * power;
        speed.stretch += 3 * power * wobble;
        // The crown lags behind the push, the base stretches.
        drive(70 * power);
        lift = 0.001;
      }
    }
    if (lift > 0) {
      liftSpeed -= GRAVITY * seconds;
      lift += liftSpeed * seconds;
      aim.stretch += liftSpeed * 0.0006;
      if (lift <= 0) {
        lift = 0;
        const hit = Math.abs(liftSpeed);
        speed.stretch -= hit * 0.021 * Math.max(wobble, 0.4);
        // The landing: the crown flies on and bulges, the sides swell, and it rings.
        drive(-hit * 0.4);
        ripple(hit * 0.2, 2);
        dent(Math.PI / 2, -hit * 0.14, 3.4);
        liftSpeed = 0;
        if (nextHop) {
          const again = nextHop;
          nextHop = 0;
          launch(again);
        }
      }
    }
    // Now and then a little jiggle of its own.
    if (state !== 'sleeping' && state !== 'typing' && melt < 0.1 && wobble) {
      nudgeIn -= seconds;
      if (nudgeIn <= 0) {
        nudgeIn = 1.8 + Math.random() * 3.4;
        if (!lift) ripple(9 + Math.random() * 9, Math.random() < 0.5 ? 2 : 3);
      }
    }
    kick *= Math.exp(-seconds * 3);
    // The sparkles.
    if (sparkling) {
      let alive = false;
      for (const s of spark) {
        if (s.life >= 1) continue;
        s.life += seconds / s.span;
        s.vy += 130 * seconds;
        s.vx *= Math.exp(-seconds * 1.6);
        s.vy *= Math.exp(-seconds * 1.2);
        s.x += s.vx * seconds;
        s.y += s.vy * seconds;
        s.turn += s.spin * seconds;
        if (s.life < 1) alive = true;
        else s.life = 1;
      }
      sparkling = alive;
    }
  };

  const springs = (seconds: number) => {
    const steps = Math.max(1, Math.ceil(seconds / 0.0085));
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
      // A finger held on the body.
      const wanted = held ? 1 : 0;
      pressedSpeed += (180 * (wanted - pressed) - 16 * pressedSpeed) * h;
      pressed += pressedSpeed * h;
      // The face lags the body: it follows the lift and the lean through a soft spring.
      faceYSpeed += (70 * (lift - faceY) - 9 * faceYSpeed) * h;
      faceY += faceYSpeed * h;
      faceXSpeed += (70 * (-pose.gazeX * 0.4 - faceX) - 10 * faceXSpeed) * h;
      faceX += faceXSpeed * h;
      slideXSpeed += (60 * (0 - slideX) - 6 * slideXSpeed + speed.lean * 60) * h;
      slideX += slideXSpeed * h;
      if (wobble) stepRing(h);
    }
    if (!wobble) {
      u.fill(0);
      uSpeed.fill(0);
    }
  };

  const tick = (dt: number) => {
    const seconds = dt / 60;
    const life = seconds * tempo;
    time += life;
    const level = voice();
    drawn += (level - drawn) * (1 - Math.exp(-dt * (level > drawn ? 0.42 : 0.15)));
    compose();
    lookAround(life);
    blinkStep(life);
    physics(seconds);
    if (expression() === LOOKS.happy && !lift) aim.lean += Math.sin(time * 3.1) * 0.04;
    springs(seconds);
    phase += life * pose.tempo * TAU;
    flowT += life * pose.flow;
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
    kick = 0;
    faceY = 0;
    faceYSpeed = 0;
    faceX = 0;
    faceXSpeed = 0;
    slideX = 0;
    slideXSpeed = 0;
    pressed = held ? 1 : 0;
    pressedSpeed = 0;
    u.fill(0);
    uSpeed.fill(0);
    for (const s of spark) s.life = 1;
    sparkling = false;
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
    // A change of mood shakes it: the wobble is what tells you it noticed.
    if (next === 'happy') {
      launch(1);
      nextHop = 0.62;
      burst(7, 1);
    } else if (next === 'error') {
      shake(rig, Math.max(2, px * 0.045));
      ripple(46, 3);
      drive(-40);
    } else if (next === 'sleeping') {
      drive(-60);
    } else if (next !== 'typing') {
      ripple(26, 2);
      dent(-Math.PI / 2, 20, 3);
    }
    refresh();
    emit('mk:state', { state: next, previous });
    onStateChange?.(next, previous);
  };

  const setLevel = (level: number) => {
    target = clamp(finite(Number(level), 0), 0, 1);
    fedAt = time;
    if (!stopTick) refresh();
  };

  /** Poke it: a dent where the finger went (the top, from the keyboard), a hop, a smile, a few sparkles. */
  const poke = (angle = -Math.PI / 2) => {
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
      dent(angle, 150, 2.4);
      ripple(22, 2);
      launch(0.72);
      burst(3, 0.7);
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
    // The finger's place on the body: one read, at the press.
    const rect = root.getBoundingClientRect();
    if (rect.width) {
      const x = (((event as PointerEvent).clientX - rect.left) / rect.width) * 120 - CX;
      const y = (((event as PointerEvent).clientY - rect.top) / rect.height) * 120 - CY;
      pressAt = Math.atan2(y, x);
      pressSpot(pressAt);
      dent(pressAt, 60, 2.2);
    }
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
  scope.on(root, 'click', (event) => {
    if (!interactive) return;
    // A click that came from a press lands where the finger was; a keyboard activation, on top.
    const { detail } = event as MouseEvent;
    poke(detail > 0 ? pressAt : -Math.PI / 2);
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
    if ('wobble' in next) wobble = clamp(finite(next.wobble, 1), 0, 2);
    if ('glow' in next) glowGain = clamp(finite(next.glow, 1), 0, 2);
    if ('speed' in next) tempo = clamp(finite(next.speed, 1), 0.25, 3);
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
    poke: () => poke(),
    set,
    character: 'jelly' as const,
    destroy: () => scope.dispose(),
  };
}
