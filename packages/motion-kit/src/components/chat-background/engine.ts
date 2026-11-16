import { gsap, registerMotion, EASE } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Chat background: soft layers that move behind the chat, a grain on top.
 *
 * `blobs` (the default) is the original look: primary-container and tertiary-container
 * 800 px radial gradients (saturate 150 %) orbit the centre, 10 s and 15 s a turn.
 * Energy (0…1, e.g. the microphone's) speeds the orbits up (10 − 3.5·e s and 15 − 4.5·e s),
 * brightens the layers (.5 + .15·e) and scales them ((1 + .1·e)·scale). Onboarding's "busy"
 * state pushes it to energy 1.6 and scale 1.8 in 0.8 s (power2.out) and back in 0.6 s
 * (power2.inOut).
 *
 * Other variants (aurora, mesh, dots, grid, plain) and every option reuse the same layers.
 * Performance rules that shape the code:
 *  - the only things that move are `transform`, `opacity` and `translate`/`scale` of layers
 *    that were rasterised once: orbits are Web Animations (compositor), their speed is the
 *    playbackRate, so a change of speed or energy never restarts them;
 *  - there is no blur filter at all: softness is the gradient's own falloff (`--mk-chat-hold`);
 *    colour and softness changes use a CSS transition of a registered property, which only
 *    repaints while that transition runs (never at rest);
 *  - the animations pause when the element is off screen or the tab is hidden, and are not
 *    created at all with reduced motion (a still composition is shown instead).
 */

export type ChatBackgroundVariant = 'blobs' | 'aurora' | 'mesh' | 'dots' | 'grid' | 'plain';
export type ChatBackgroundPreset = 'calm' | 'vivid' | 'night' | 'paper' | 'studio';

export interface ChatBackgroundOptions {
  /** 0…1 (the microphone's); onboarding's busy state goes to 1.6. */
  energy?: number;
  scale?: number;
  /** Look of the background. Default `'blobs'`. */
  variant?: ChatBackgroundVariant;
  /** Named combination of options; any option given explicitly wins over it. */
  preset?: ChatBackgroundPreset;
  /** One to four CSS colours (tokens welcome: `var(--md-sys-color-primary)`); default the theme's. */
  colors?: string[] | string;
  /** Layers: 2…5 (blobs, bands, points, glows). Default depends on the variant. */
  blobs?: number;
  /** Diameter of a blob in px (the other variants scale with it). Default 800. */
  size?: number;
  /** Softness of the edge, 0 (crisp) … 1 (as soft as it gets, the default). */
  blur?: number;
  /** Opacity multiplier of the layers, 0…2. Default 1. */
  intensity?: number;
  /** Speed multiplier of the motion, independent of energy, 0…4. Default 1. */
  speed?: number;
  /** Grain on top. Default true. */
  grain?: boolean;
  /** Grain opacity, 0…1. Default .3. */
  grainStrength?: number;
  /** Fill under the layers (any CSS colour). Default none. */
  background?: string;
  /** The composition leans subtly towards the pointer. Default false. */
  interactive?: boolean;
  /** Stops the motion (the composition stays). */
  paused?: boolean;
}

/** Every option resolved: defaults, then the preset, then what was given. */
export interface ChatBackgroundConfig {
  variant: ChatBackgroundVariant;
  preset: ChatBackgroundPreset | null;
  colors: string[] | null;
  blobs: number;
  size: number;
  blur: number;
  intensity: number;
  speed: number;
  grain: boolean;
  grainStrength: number;
  background: string;
  interactive: boolean;
  paused: boolean;
}

export interface ChatBackgroundInstance extends Instance {
  setEnergy(energy: number): void;
  setScale(scale: number): void;
  /** Change any option in place (no rebuild, smooth). `undefined` or `null` gives the option back to its preset or default. */
  set(options: ChatBackgroundOptions): void;
  /** Onboarding's busy state: energy 1.6 / scale 1.8, or back to rest. */
  busy(on: boolean): void;
  readonly energy: number;
  readonly scale: number;
  /** The options in effect (defaults, preset and explicit values merged). */
  readonly options: ChatBackgroundConfig;
}

export const CHAT_BACKGROUND_VARIANTS: readonly ChatBackgroundVariant[] = ['blobs', 'aurora', 'mesh', 'dots', 'grid', 'plain'];

const tone = (name: string) => `var(--md-sys-color-${name})`;

/** Named combinations. Built with theme tokens, so they follow the 19 themes and light/dark. */
export const CHAT_BACKGROUND_PRESETS: Readonly<Record<ChatBackgroundPreset, Readonly<ChatBackgroundOptions>>> = {
  calm: { variant: 'blobs', blobs: 3, speed: 0.55, intensity: 0.85, grainStrength: 0.22, colors: [tone('primary-container'), tone('tertiary-container'), tone('secondary-container')] },
  vivid: { variant: 'blobs', blobs: 4, size: 900, speed: 1.6, intensity: 1.5, grainStrength: 0.28, colors: [tone('primary'), tone('tertiary'), tone('secondary'), tone('primary-container')] },
  night: { variant: 'aurora', blobs: 3, speed: 0.7, intensity: 1.1, grainStrength: 0.34, background: tone('surface-container-lowest'), colors: [tone('primary'), tone('tertiary'), tone('secondary')] },
  paper: { variant: 'dots', blobs: 2, speed: 0.6, intensity: 0.8, grainStrength: 0.5, background: tone('surface-container-low'), colors: [tone('primary-container'), tone('tertiary-container')] },
  studio: { variant: 'grid', blobs: 2, speed: 0.5, intensity: 0.7, grainStrength: 0.18, background: tone('surface-container-lowest'), colors: [tone('primary-container'), tone('secondary-container')] },
};

const VARIANT_COUNT: Record<ChatBackgroundVariant, number> = { blobs: 2, aurora: 3, mesh: 4, dots: 2, grid: 2, plain: 1 };
const BASE_SIZE = 800;
const SLOTS = 4;

/** How each variant lays out and moves its layers: CSS custom properties, and the keyframes. */
interface Motion {
  frames: Keyframe[];
  /** Seconds of one pass at rest. */
  p: number;
  /** How much energy shortens that pass (p·(1 − k·e)). */
  k: number;
  alternate: boolean;
  easing: string;
}
interface Plan {
  vars: Record<string, string>;
  motion: Motion | null;
}

const orbit = (a: number, r: number) => `rotate(${a}deg) translate(${r}px) rotate(${-a}deg)`;
// angle at the start, radius, direction (+1 clockwise), seconds a turn, energy factor, size, depth of the lean.
const ORBITS = [
  { a: 0, r: 150, dir: 1, p: 10, k: 0.35, s: 1, d: 1 },
  { a: -90, r: 120, dir: -1, p: 15, k: 0.3, s: 1, d: 0.6 },
  { a: 135, r: 210, dir: 1, p: 19, k: 0.3, s: 0.9, d: 1.4 },
  { a: 45, r: 100, dir: -1, p: 13, k: 0.35, s: 1.05, d: 0.8 },
  { a: -160, r: 180, dir: 1, p: 23, k: 0.3, s: 0.8, d: 1.2 },
] as const;
// top %, angle, seconds a pass, size of the band.
const BANDS = [
  { top: 6, a: -14, p: 26, k: 0.3, s: 1, d: 0.6 },
  { top: 30, a: 8, p: 34, k: 0.3, s: 1.05, d: 1 },
  { top: 52, a: -6, p: 30, k: 0.3, s: 0.95, d: 0.8 },
  { top: 70, a: 12, p: 40, k: 0.3, s: 1, d: 1.3 },
  { top: 18, a: -22, p: 44, k: 0.3, s: 0.9, d: 1.1 },
] as const;
// left %, top %, drift in px, seconds a pass.
const POINTS = [
  { x: 20, y: 18, dx: 70, dy: 50, p: 17, k: 0.3, s: 1, d: 1 },
  { x: 82, y: 22, dx: -60, dy: 60, p: 21, k: 0.3, s: 0.95, d: 0.7 },
  { x: 74, y: 86, dx: -70, dy: -45, p: 19, k: 0.3, s: 1.05, d: 1.3 },
  { x: 16, y: 80, dx: 55, dy: -60, p: 23, k: 0.3, s: 1, d: 0.9 },
  { x: 50, y: 52, dx: 40, dy: 40, p: 27, k: 0.3, s: 0.8, d: 0.5 },
] as const;

const SELF_EASE = 'ease-in-out';

function planOf(variant: ChatBackgroundVariant, i: number): Plan {
  if (variant === 'aurora') {
    const b = BANDS[i % BANDS.length]!;
    return {
      vars: { '--mk-chat-top': `${b.top}%`, '--mk-chat-a': `${b.a}deg`, '--mk-chat-s': String(b.s), '--mk-chat-d': String(b.d) },
      motion: {
        frames: [{ transform: `rotate(${b.a - 3}deg) translateX(-14%) scaleY(0.9)` }, { transform: `rotate(${b.a + 3}deg) translateX(14%) scaleY(1.12)` }],
        p: b.p,
        k: b.k,
        alternate: true,
        easing: SELF_EASE,
      },
    };
  }
  if (variant === 'mesh') {
    const m = POINTS[i % POINTS.length]!;
    return {
      vars: { '--mk-chat-x': `${m.x}%`, '--mk-chat-y': `${m.y}%`, '--mk-chat-s': String(m.s), '--mk-chat-d': String(m.d) },
      motion: {
        frames: [{ transform: `translate(${-m.dx}px, ${-m.dy}px) scale(0.94)` }, { transform: `translate(${m.dx}px, ${m.dy}px) scale(1.1)` }],
        p: m.p,
        k: m.k,
        alternate: true,
        easing: SELF_EASE,
      },
    };
  }
  if (variant === 'plain') {
    return {
      vars: { '--mk-chat-d': '0.5' },
      motion: { frames: [{ transform: 'scale(0.92)' }, { transform: 'scale(1.08)' }], p: 12, k: 0.3, alternate: true, easing: SELF_EASE },
    };
  }
  // blobs, dots and grid: orbits.
  const o = ORBITS[i % ORBITS.length]!;
  return {
    vars: { '--mk-chat-a': `${o.a}deg`, '--mk-chat-r': `${o.r}px`, '--mk-chat-s': String(o.s), '--mk-chat-d': String(o.d) },
    motion: {
      frames: [{ transform: orbit(o.a, o.r) }, { transform: orbit(o.a + 360 * o.dir, o.r) }],
      p: o.p,
      k: o.k,
      alternate: false,
      easing: 'linear',
    },
  };
}

interface Layer {
  el: HTMLElement;
  motion: Motion | null;
  anim: Animation | null;
}
interface Stage {
  el: HTMLElement;
  variant: ChatBackgroundVariant;
  layers: Layer[];
  extra: HTMLElement[];
}

const instances = new WeakMap<Element, ChatBackgroundInstance>();

/** The background instance running on `el` (steps and chat use it to drive the energy). */
export const chatBackgroundOf = (el: Element | null | undefined) => (el ? (instances.get(el) ?? null) : null);

const clampNumber = (value: unknown, min: number, max: number): number | undefined => {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
};

/** `a, rgb(1 2 3 / .5), var(--x)` or a JSON array → colours (commas inside parentheses do not split). */
export function parseColors(value: unknown): string[] | undefined {
  let list: string[] = [];
  if (Array.isArray(value)) list = value.filter((item): item is string => typeof item === 'string');
  else if (typeof value === 'string') {
    const text = value.trim();
    if (text.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(text);
        if (Array.isArray(parsed)) list = parsed.filter((item): item is string => typeof item === 'string');
      } catch {
        // fall through: not JSON
      }
    } else {
      let depth = 0;
      let start = 0;
      for (let i = 0; i <= text.length; i++) {
        const c = text[i];
        if (c === '(') depth++;
        else if (c === ')') depth = Math.max(0, depth - 1);
        else if ((c === ',' && depth === 0) || i === text.length) {
          list.push(text.slice(start, i));
          start = i + 1;
        }
      }
    }
  }
  const colors = list.map((color) => color.trim()).filter(Boolean).slice(0, SLOTS);
  return colors.length ? colors : undefined;
}

/** Clean one option; `undefined` means "not given". */
function sanitize<K extends keyof ChatBackgroundOptions>(key: K, value: unknown): ChatBackgroundOptions[K] | undefined {
  if (value === undefined || value === null) return undefined;
  let out: unknown;
  switch (key) {
    case 'variant':
      out = CHAT_BACKGROUND_VARIANTS.includes(value as ChatBackgroundVariant) ? value : undefined;
      break;
    case 'preset':
      out = typeof value === 'string' && value in CHAT_BACKGROUND_PRESETS ? value : undefined;
      break;
    case 'colors':
      out = parseColors(value);
      break;
    case 'blobs':
      out = (() => {
        const n = clampNumber(value, 1, 5);
        return n === undefined ? undefined : Math.round(n);
      })();
      break;
    case 'size':
      out = clampNumber(value, 200, 2000);
      break;
    case 'blur':
      out = clampNumber(value, 0, 1);
      break;
    case 'intensity':
      out = clampNumber(value, 0, 2);
      break;
    case 'speed':
      out = clampNumber(value, 0, 4);
      break;
    case 'grainStrength':
      out = clampNumber(value, 0, 1);
      break;
    case 'grain':
    case 'interactive':
    case 'paused':
      out = value === 'false' ? false : value === 'true' || value === '' ? true : typeof value === 'boolean' ? value : Boolean(value);
      break;
    case 'background':
      out = typeof value === 'string' && value.trim() ? value.trim() : undefined;
      break;
    default:
      out = undefined;
  }
  return out as ChatBackgroundOptions[K] | undefined;
}

const OPTION_KEYS = ['variant', 'preset', 'colors', 'blobs', 'size', 'blur', 'intensity', 'speed', 'grain', 'grainStrength', 'background', 'interactive', 'paused'] as const;
type OptionKey = (typeof OPTION_KEYS)[number];

/** Defaults, then the preset, then what was given: the options in effect. */
export function resolveChatBackground(explicit: ChatBackgroundOptions): ChatBackgroundConfig {
  const preset = explicit.preset ? CHAT_BACKGROUND_PRESETS[explicit.preset] : undefined;
  const pick = <K extends OptionKey>(key: K): ChatBackgroundOptions[K] | undefined => explicit[key] ?? preset?.[key];
  const variant = pick('variant') ?? 'blobs';
  return {
    variant,
    preset: explicit.preset ?? null,
    colors: pick('colors') ? (parseColors(pick('colors')) ?? null) : null,
    blobs: variant === 'plain' ? 1 : (pick('blobs') ?? VARIANT_COUNT[variant]),
    size: pick('size') ?? BASE_SIZE,
    blur: pick('blur') ?? 1,
    intensity: pick('intensity') ?? 1,
    speed: pick('speed') ?? 1,
    grain: pick('grain') ?? true,
    grainStrength: pick('grainStrength') ?? 0.3,
    background: pick('background') ?? '',
    interactive: pick('interactive') ?? false,
    paused: pick('paused') ?? false,
  };
}

export function createChatBackground(root: HTMLElement | null, options: ChatBackgroundOptions = {}): ChatBackgroundInstance {
  if (!root) {
    warnOnce('chat-background: missing root');
    return inert({ setEnergy() {}, setScale() {}, set() {}, busy() {}, energy: 0, scale: 1, options: resolveChatBackground({}) });
  }
  registerMotion();
  const scope = createScope();
  const state = { energy: Number.isFinite(options.energy) ? (options.energy as number) : 0, scale: Number.isFinite(options.scale) ? (options.scale as number) : 1 };
  const view = { size: BASE_SIZE };
  const explicit: ChatBackgroundOptions = {};
  for (const key of OPTION_KEYS) {
    const value = sanitize(key, options[key]);
    if (value !== undefined) (explicit as Record<string, unknown>)[key] = value;
  }
  let config = resolveChatBackground(explicit);
  view.size = config.size;

  let noise = root.querySelector<HTMLElement>(':scope > .mk-chat-background__noise');
  if (!noise) {
    noise = document.createElement('div');
    noise.className = 'mk-chat-background__noise';
    noise.setAttribute('aria-hidden', 'true');
    root.append(noise);
    const created = noise;
    scope.add(() => created.remove());
  }
  const grainEl = noise;
  scope.attr(root, 'aria-hidden', 'true');

  // Custom properties this instance wrote on the root (only these are removed on destroy).
  const written = new Set<string>();
  const cache = new Map<string, string>();
  const put = (name: string, value: string) => {
    if (cache.get(name) === value) return;
    cache.set(name, value);
    written.add(name);
    root.style.setProperty(name, value);
  };
  const drop = (name: string) => {
    if (!written.has(name)) return;
    written.delete(name);
    cache.delete(name);
    root.style.removeProperty(name);
  };
  scope.add(() => {
    gsap.killTweensOf(state);
    gsap.killTweensOf(view);
    for (const name of written) root.style.removeProperty(name);
    written.clear();
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });

  // ---- running state: off screen, hidden tab, paused option, reduced motion --------------
  let inView = true;
  let tabVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
  const running = () => !config.paused && inView && tabVisible;
  const motionAllowed = () => !reduced();
  const currentEnergy = () => Math.min(1.6, Math.max(0, state.energy));

  const rateOf = (layer: Layer) => {
    const m = layer.motion;
    if (!m) return 0;
    const e = currentEnergy();
    return Math.min(12, config.speed * (m.p / Math.max(1, m.p * (1 - m.k * e))));
  };

  const startLayer = (layer: Layer) => {
    const m = layer.motion;
    if (layer.anim || !m || !motionAllowed() || typeof layer.el.animate !== 'function') return;
    const anim = layer.el.animate(m.frames, { duration: m.p * 1000, iterations: Infinity, direction: m.alternate ? 'alternate' : 'normal', easing: m.easing });
    anim.playbackRate = rateOf(layer);
    if (!running()) anim.pause();
    layer.anim = anim;
  };
  const stopLayer = (layer: Layer) => {
    layer.anim?.cancel();
    layer.anim = null;
  };

  const stages: Stage[] = [];
  const allLayers = () => stages.flatMap((stage) => stage.layers);
  const syncRates = () => {
    for (const layer of allLayers()) if (layer.anim) layer.anim.playbackRate = rateOf(layer);
  };
  const syncRun = () => {
    const play = running();
    for (const layer of allLayers()) {
      if (!layer.anim) continue;
      if (play && layer.anim.playState === 'paused') layer.anim.play();
      else if (!play && layer.anim.playState === 'running') layer.anim.pause();
    }
  };
  const syncMotion = () => {
    const allowed = motionAllowed();
    for (const layer of allLayers()) (allowed ? startLayer : stopLayer)(layer);
    syncRates();
  };

  // ---- stage: the layers of one variant ---------------------------------------------------
  const makeLayer = (stage: Stage, i: number): Layer => {
    const el = document.createElement('div');
    el.className = 'mk-chat-background__layer';
    el.dataset.slot = String((i % SLOTS) + 1);
    el.dataset.i = String(i);
    const plan = planOf(stage.variant, i);
    for (const [name, value] of Object.entries(plan.vars)) el.style.setProperty(name, value);
    return { el, motion: plan.motion, anim: null };
  };

  const fade = (el: HTMLElement, from: number, to: number, ms: number, done?: () => void) => {
    if (typeof el.animate !== 'function' || !motionAllowed()) {
      done?.();
      return;
    }
    const anim = el.animate({ opacity: [from, to] }, { duration: ms, easing: 'ease', fill: 'forwards' });
    anim.onfinish = () => {
      anim.cancel();
      done?.();
    };
  };

  const buildStage = (variant: ChatBackgroundVariant, count: number): Stage => {
    const el = document.createElement('div');
    el.className = 'mk-chat-background__stage';
    el.dataset.mkVariant = variant;
    const stage: Stage = { el, variant, layers: [], extra: [] };
    for (let i = 0; i < count; i++) {
      const layer = makeLayer(stage, i);
      stage.layers.push(layer);
      el.append(layer.el);
    }
    if (variant === 'dots' || variant === 'grid') {
      const pattern = document.createElement('div');
      pattern.className = 'mk-chat-background__pattern';
      pattern.dataset.pattern = variant;
      el.append(pattern);
      stage.extra.push(pattern);
    }
    return stage;
  };

  const retire = (stage: Stage) => {
    const index = stages.indexOf(stage);
    if (index >= 0) stages.splice(index, 1);
    const finish = () => {
      for (const layer of stage.layers) stopLayer(layer);
      stage.el.remove();
    };
    // It keeps moving while it fades out; it no longer follows energy or speed.
    fade(stage.el, 1, 0, 700, finish);
  };
  scope.add(() => {
    for (const layer of allLayers()) stopLayer(layer);
    for (const el of root.querySelectorAll(':scope > .mk-chat-background__stage')) el.remove();
    stages.length = 0;
  });

  const mountStage = (variant: ChatBackgroundVariant, count: number, animate: boolean) => {
    const stage = buildStage(variant, count);
    stages.push(stage);
    root.append(stage.el);
    for (const layer of stage.layers) startLayer(layer);
    if (animate) fade(stage.el, 0, 1, 700);
    return stage;
  };

  const resizeStage = (stage: Stage, count: number) => {
    while (stage.layers.length < count) {
      const layer = makeLayer(stage, stage.layers.length);
      stage.layers.push(layer);
      stage.el.insertBefore(layer.el, stage.extra[0] ?? null);
      startLayer(layer);
      fade(layer.el, 0, 1, 900);
    }
    while (stage.layers.length > count) {
      const layer = stage.layers.pop()!;
      const finish = () => {
        stopLayer(layer);
        layer.el.remove();
      };
      fade(layer.el, 1, 0, 700, finish);
    }
  };

  // ---- painting: custom properties the CSS reads ------------------------------------------
  const paint = () => {
    const e = Math.max(0, state.energy);
    put('--mk-chat-orbit-1', `${Math.max(1, 10 - 3.5 * e).toFixed(3)}s`);
    put('--mk-chat-orbit-2', `${Math.max(1, 15 - 4.5 * e).toFixed(3)}s`);
    put('--mk-chat-blob-opacity', ((0.5 + 0.15 * e) * config.intensity).toFixed(3));
    put('--mk-chat-scale', ((1 + 0.1 * e) * state.scale * (view.size / BASE_SIZE)).toFixed(3));
    if (config.variant !== 'blobs') {
      put('--mk-chat-energy', currentEnergy().toFixed(3));
      put('--mk-chat-intensity', config.intensity.toFixed(3));
    } else {
      drop('--mk-chat-energy');
      drop('--mk-chat-intensity');
    }
  };

  // ---- pointer lean ----------------------------------------------------------------------
  const lean = { x: 0, y: 0, tx: 0, ty: 0, frame: 0, listening: false };
  const stepLean = () => {
    lean.frame = 0;
    lean.x += (lean.tx - lean.x) * 0.09;
    lean.y += (lean.ty - lean.y) * 0.09;
    const settled = Math.abs(lean.tx - lean.x) < 0.002 && Math.abs(lean.ty - lean.y) < 0.002;
    if (settled) {
      lean.x = lean.tx;
      lean.y = lean.ty;
    }
    put('--mk-chat-lx', lean.x.toFixed(4));
    put('--mk-chat-ly', lean.y.toFixed(4));
    if (!settled) lean.frame = requestAnimationFrame(stepLean);
  };
  const kickLean = () => {
    if (!lean.frame) lean.frame = requestAnimationFrame(stepLean);
  };
  scope.add(() => cancelAnimationFrame(lean.frame));
  let stopLean: (() => void) | null = null;
  const setLean = (on: boolean) => {
    if (on && motionAllowed() && !stopLean) {
      const host = root.parentElement ?? root;
      const move = (event: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        lean.tx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        lean.ty = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        kickLean();
      };
      const leave = () => {
        lean.tx = 0;
        lean.ty = 0;
        kickLean();
      };
      host.addEventListener('pointermove', move, { passive: true });
      host.addEventListener('pointerleave', leave);
      stopLean = () => {
        host.removeEventListener('pointermove', move);
        host.removeEventListener('pointerleave', leave);
      };
    } else if (!on && stopLean) {
      stopLean();
      stopLean = null;
      lean.tx = 0;
      lean.ty = 0;
      kickLean();
    }
  };
  scope.add(() => {
    stopLean?.();
    stopLean = null;
  });

  // ---- applying options -------------------------------------------------------------------
  let applied: ChatBackgroundConfig | null = null;
  let live = false;
  const apply = () => {
    const previous = applied;
    const next = resolveChatBackground(explicit);
    config = next;
    applied = next;
    if (live) scope.attr(root, 'data-live', '');

    const stage = stages[stages.length - 1];
    if (!stage) mountStage(next.variant, next.blobs, false);
    else if (previous && previous.variant !== next.variant) {
      for (const old of [...stages]) retire(old);
      mountStage(next.variant, next.blobs, true);
    } else if (stage.layers.length !== next.blobs) resizeStage(stage, next.blobs);

    if (!previous || previous.colors?.join('\n') !== next.colors?.join('\n')) {
      for (let slot = 1; slot <= SLOTS; slot++) {
        const colors = next.colors;
        if (colors?.length) put(`--mk-chat-blob-${slot}`, colors[(slot - 1) % colors.length]!);
        else drop(`--mk-chat-blob-${slot}`);
      }
    }
    if (!previous || previous.background !== next.background) {
      if (next.background) put('--mk-chat-background-color', next.background);
      else drop('--mk-chat-background-color');
    }
    if (!previous || previous.blur !== next.blur) {
      if (next.blur === 1) drop('--mk-chat-hold');
      else put('--mk-chat-hold', `${((1 - next.blur) * 0.85 * 70).toFixed(2)}%`);
    }
    if (!previous || previous.grainStrength !== next.grainStrength) {
      if (next.grainStrength === 0.3) drop('--mk-chat-grain');
      else put('--mk-chat-grain', String(next.grainStrength));
    }
    grainEl.toggleAttribute('data-off', !next.grain);
    if (!previous || previous.size !== next.size) {
      gsap.killTweensOf(view);
      if (!previous || reduced()) view.size = next.size;
      else gsap.to(view, { size: next.size, duration: 0.7, ease: EASE.swatch, onUpdate: paint });
    }
    if (!previous || previous.speed !== next.speed) syncRates();
    setLean(next.interactive);
    syncRun();
    paint();
  };

  const instance: ChatBackgroundInstance = {
    setEnergy(energy: number) {
      state.energy = Number.isFinite(energy) ? energy : 0;
      paint();
      syncRates();
    },
    setScale(scale: number) {
      state.scale = Number.isFinite(scale) ? scale : 1;
      paint();
    },
    set(next: ChatBackgroundOptions) {
      if (scope.disposed) return;
      if ('energy' in next) instance.setEnergy(next.energy as number);
      if ('scale' in next) instance.setScale(next.scale as number);
      let touched = false;
      for (const key of OPTION_KEYS) {
        if (!(key in next)) continue;
        const value = sanitize(key, next[key]);
        if (value === undefined) delete explicit[key];
        else (explicit as Record<string, unknown>)[key] = value;
        touched = true;
      }
      if (!touched) return;
      live = true;
      apply();
    },
    busy(on: boolean) {
      const to = on ? { energy: 1.6, scale: 1.8 } : { energy: 0, scale: 1 };
      gsap.killTweensOf(state);
      if (reduced()) {
        Object.assign(state, to);
        paint();
        syncRates();
        return;
      }
      gsap.to(state, {
        ...to,
        duration: on ? TIMING.onboarding.busy : TIMING.onboarding.idle,
        ease: on ? 'power2.out' : 'power2.inOut',
        onUpdate: () => {
          paint();
          syncRates();
        },
      });
    },
    get energy() {
      return state.energy;
    },
    get scale() {
      return state.scale;
    },
    get options() {
      return { ...config, colors: config.colors ? [...config.colors] : null };
    },
    destroy() {
      instances.delete(root);
      scope.dispose();
      delete root.dataset.mkReady;
    },
  };

  apply();

  // Off screen and hidden tabs do no work; reduced motion is followed live.
  if (typeof IntersectionObserver === 'function') {
    scope.observe(
      new IntersectionObserver((entries) => {
        for (const entry of entries) inView = entry.isIntersecting;
        syncRun();
      }),
    ).observe(root);
  }
  if (typeof document !== 'undefined') {
    scope.on(document, 'visibilitychange', () => {
      tabVisible = document.visibilityState !== 'hidden';
      syncRun();
    });
  }
  if (typeof matchMedia === 'function') {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    if (typeof query.addEventListener === 'function') {
      scope.on(query, 'change', () => {
        syncMotion();
        setLean(config.interactive);
      });
    }
  }

  instances.set(root, instance);
  root.dataset.mkReady = '';
  return instance;
}
