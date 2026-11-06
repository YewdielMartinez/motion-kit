import { gsap, EASE, registerMotion } from '../../core/gsap';
import { subscribe } from '../../core/loop';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Voice aura: a soft, living colour field anchored to the bottom of its
 * container, like a voice assistant's. Five blurred radial blobs and a bright
 * floor drift on their own clock; the voice's level (0…1, from a microphone or
 * a playing element through an AnalyserNode, or given by the app) lifts the
 * field, brightens it, swells each blob in a cascade from the centre and speeds
 * the clock up. The target level changes at once; the drawing eases toward it
 * every frame (fast attack, slower release), so it never jitters.
 *
 * States: idle breathes slowly; listening gathers the blobs into a column
 * (the user's voice); speaking spreads them wide with a ripple (the AI's);
 * thinking is a slow shimmer that travels across them. A state change eases
 * size, spread and tempo and crossfades the colours (registered custom
 * properties), so nothing jumps. Showing it rises out of the bottom with blur
 * (pop curve); hiding sinks it (blur-away). Colours default to the theme's
 * roles, so it works in every theme, light and dark.
 *
 * Cost: one subscription to the kit's shared ticker, only while the aura is
 * near the viewport, the page is visible and there is something to draw
 * (it sleeps hidden, and under reduced motion unless audio is connected).
 * Only transforms and opacity are written per frame; nothing is measured.
 * Reduced motion: no drift, ripple or entrance; a still gradient whose height
 * follows the level directly.
 */

export type VoiceAuraState = 'idle' | 'listening' | 'speaking' | 'thinking';

/** One list for every state, or one per state (up to three colours each). */
export type VoiceAuraColors = string[] | Partial<Record<VoiceAuraState, string[]>>;

export interface VoiceAuraOptions {
  /** Default 'idle'. */
  state?: VoiceAuraState;
  /** The voice's level, 0…1 (default 0). */
  level?: number;
  /** Multiplier of the idle drift (default 1, 0…4). */
  speed?: number;
  /** How much the level deforms and swells the field, 0…1 (default 0.6). */
  expressiveness?: number;
  /** Overall opacity, 0…1 (default 1). */
  intensity?: number;
  /** The field's full height: px (number) or any CSS length (default '55%' of the container). null = the CSS default. */
  height?: number | string | null;
  /** CSS colours. Default: the theme's roles for each state. null = back to the theme. */
  colors?: VoiceAuraColors | null;
  /** false starts hidden (show() rises it). Default true. */
  visible?: boolean;
}

export interface VoiceAuraConnectOptions {
  /** Stop the stream's tracks when it is disconnected (default false: the tracks are yours). */
  stopTracks?: boolean;
}

export interface VoiceAuraInstance extends Instance {
  setState(state: VoiceAuraState): void;
  readonly state: VoiceAuraState;
  /** The level the aura goes toward, 0…1 (ignored while audio is connected: the analysis wins). */
  setLevel(level: number): void;
  /** The target level (changes at once; the drawing eases toward it). */
  readonly level: number;
  /** Change any option live (the audio and the drawing carry on). */
  set(options: VoiceAuraOptions): void;
  show(): void;
  hide(): void;
  readonly visible: boolean;
  /** Follow a microphone (or any) stream's loudness. */
  connect(stream: MediaStream, options?: VoiceAuraConnectOptions): Promise<void>;
  /** Ask for the microphone and follow it; its tracks stop on disconnect() and destroy(). */
  connectMicrophone(constraints?: MediaTrackConstraints | boolean): Promise<MediaStream>;
  /** Follow a playing <audio>/<video> (it keeps sounding). */
  connectElement(media: HTMLMediaElement): Promise<void>;
  /** Stop following the audio; the level falls back to 0. */
  disconnect(): void;
  readonly connected: boolean;
}

export const VOICE_AURA_STATES: readonly VoiceAuraState[] = ['idle', 'listening', 'speaking', 'thinking'];

/** Each state's look; the drawing eases from one to the next. */
interface Look {
  /** Field height at level 0 (fraction of the full height). */
  base: number;
  bright: number;
  /** Horizontal spread of the blobs (1 = their home). */
  spread: number;
  /** Clock rate. */
  tempo: number;
  /** Slow breathing of the height. */
  breathe: number;
  /** Ripple across the blobs while speaking. */
  ripple: number;
  /** Travelling shimmer while thinking. */
  shimmer: number;
}

const LOOKS: Record<VoiceAuraState, Look> = {
  idle: { base: 0.5, bright: 0.62, spread: 1, tempo: 0.55, breathe: 0.08, ripple: 0, shimmer: 0 },
  listening: { base: 0.6, bright: 0.86, spread: 0.55, tempo: 1, breathe: 0.03, ripple: 0, shimmer: 0 },
  speaking: { base: 0.66, bright: 0.94, spread: 1.18, tempo: 1.15, breathe: 0.03, ripple: 1, shimmer: 0 },
  thinking: { base: 0.56, bright: 0.76, spread: 1, tempo: 0.75, breathe: 0.05, ripple: 0, shimmer: 1 },
};
const LOOK_KEYS = Object.keys(LOOKS.idle) as Array<keyof Look>;

/** Blobs: home x (fraction of the width from the centre), size (fractions of the field), colour slot, drift rates and phase. */
const BLOBS = [
  { x: -0.34, w: 0.62, h: 1.5, slot: 1, alpha: 1, fx: 0.62, fy: 0.81, ph: 0 },
  { x: 0.34, w: 0.6, h: 1.42, slot: 2, alpha: 0.92, fx: 0.54, fy: 0.93, ph: 1.7 },
  { x: 0, w: 0.66, h: 1.62, slot: 3, alpha: 0.82, fx: 0.43, fy: 0.74, ph: 3.1 },
  { x: -0.12, w: 0.44, h: 1.2, slot: 2, alpha: 0.86, fx: 0.79, fy: 0.66, ph: 4.4 },
  { x: 0.16, w: 0.42, h: 1.12, slot: 1, alpha: 0.76, fx: 0.71, fy: 1.02, ph: 5.6 },
];

const ATTACK = 0.42;
const RELEASE = 0.085;
const LOOK_RATE = 0.06;
const SHOW = 0.9;
const HIDE = 0.55;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const finite = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
const fixed = (n: number) => n.toFixed(3);

type AudioCtor = typeof AudioContext;
const audioContextClass = (): AudioCtor | undefined =>
  (globalThis as { AudioContext?: AudioCtor }).AudioContext ?? (globalThis as { webkitAudioContext?: AudioCtor }).webkitAudioContext;

/** One context and one source per media element: the platform allows a single source per element. */
let elementContext: AudioContext | null = null;
const mediaSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

interface Link {
  analyser: AnalyserNode;
  buffer: Float32Array<ArrayBuffer>;
  bytes: Uint8Array<ArrayBuffer> | null;
  kind: 'stream' | 'element';
  release(): void;
}

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

export function createVoiceAura(root: HTMLElement | null, options: VoiceAuraOptions = {}): VoiceAuraInstance {
  if (!root) {
    warnOnce('voice-aura: missing root');
    return inert({
      setState() {},
      state: 'idle' as VoiceAuraState,
      setLevel() {},
      level: 0,
      set() {},
      show() {},
      hide() {},
      visible: false,
      connect: async () => {},
      connectMicrophone: () => Promise.reject(new Error('voice-aura: missing root')),
      connectElement: async () => {},
      disconnect() {},
      connected: false,
    });
  }
  registerMotion();
  const scope = createScope();
  const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let still = reduced();

  let state: VoiceAuraState = VOICE_AURA_STATES.includes(options.state as VoiceAuraState) ? options.state! : 'idle';
  let target = clamp(finite(options.level, 0), 0, 1);
  let speed = clamp(finite(options.speed, 1), 0, 4);
  let expressiveness = clamp(finite(options.expressiveness, 0.6), 0, 1);
  let intensity = clamp(finite(options.intensity, 1), 0, 1);
  let visible = options.visible !== false;

  // ── Markup: a decorative field of blobs and a floor, behind everything and never in the way.
  const field = document.createElement('span');
  field.dataset.mkAuraField = '';
  const blobs = BLOBS.map((blob, i) => {
    const el = document.createElement('span');
    el.dataset.mkAuraBlob = String(i + 1);
    Object.assign(el.style, {
      left: `${fixed(50 - blob.w * 50)}%`,
      bottom: `${fixed(-blob.h * 50)}%`,
      width: `${fixed(blob.w * 100)}%`,
      height: `${fixed(blob.h * 100)}%`,
    });
    el.style.setProperty('--mk-aura-color', `var(--mk-voice-aura-c${blob.slot})`);
    field.append(el);
    return el;
  });
  const floor = document.createElement('span');
  floor.dataset.mkAuraFloor = '';
  field.append(floor);
  root.append(field);
  scope.add(() => field.remove());
  scope.attr(root, 'aria-hidden', 'true');
  scope.attr(root, 'data-mk-state', state);

  // Inline custom properties this instance writes on the root, removed on destroy.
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
  const originalStyle = root.getAttribute('style');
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

  const applyHeight = (height: VoiceAuraOptions['height']) => {
    if (height === null || height === undefined || height === '') return setVar('--mk-voice-aura-height', null);
    if (typeof height === 'number') return setVar('--mk-voice-aura-height', Number.isFinite(height) ? `${Math.max(0, height)}px` : null);
    const text = String(height).trim();
    setVar('--mk-voice-aura-height', /^\d+(\.\d+)?$/.test(text) ? `${text}px` : text);
  };
  const applyColors = (colors: VoiceAuraOptions['colors']) => {
    for (const each of VOICE_AURA_STATES) for (let n = 1; n <= 3; n++) setVar(`--mk-voice-aura-${each}-${n}`, null);
    if (!colors) return;
    for (const each of VOICE_AURA_STATES) {
      const list = (Array.isArray(colors) ? colors : colors[each])?.filter((color) => typeof color === 'string' && color.trim());
      if (!list?.length) continue;
      for (let n = 1; n <= 3; n++) setVar(`--mk-voice-aura-${each}-${n}`, list[(n - 1) % list.length]!.trim());
    }
  };
  applyHeight(options.height);
  applyColors(options.colors);

  // ── What is drawn: eased toward the target every frame.
  const look: Look = { ...LOOKS[state] };
  const motion = { presence: visible && still ? 1 : 0 };
  let drawn = target;
  const blobLevels = BLOBS.map(() => target);
  let clock = Math.random() * 40;
  let link: Link | null = null;
  let audioLevel = 0;
  let request = 0;

  const last: string[] = [];
  const write = (el: HTMLElement, slot: number, prop: 'transform' | 'opacity' | 'filter', value: string) => {
    if (last[slot] === value) return;
    last[slot] = value;
    el.style[prop] = value;
  };

  const render = () => {
    const presence = motion.presence;
    const level = drawn;
    const breath = still ? 0 : Math.sin(clock * 2.2);
    const reach = 0.45 + 0.55 * expressiveness;
    const height = Math.min(1.08, look.base * (1 + look.breathe * breath) + level * (1 - look.base) * reach);
    const opacity = clamp(presence, 0, 1) * intensity * look.bright * Math.min(1, 0.78 + 0.32 * level);
    const rise = (1 - presence) * 38;
    write(field, 0, 'transform', `translate3d(0, ${fixed(rise)}%, 0) scaleY(${fixed(height)})`);
    write(field, 1, 'opacity', fixed(opacity));
    write(field, 2, 'filter', presence < 0.995 && !still ? `blur(${fixed(Math.max(0, 1 - presence) * 28)}px)` : '');
    blobs.forEach((el, i) => {
      const blob = BLOBS[i]!;
      const local = blobLevels[i]!;
      const home = blob.x * look.spread;
      const driftX = still ? 0 : Math.sin(clock * blob.fx + blob.ph) * 0.07 + look.shimmer * 0.05 * Math.sin(clock * 0.9 + blob.ph);
      const driftY = still ? 0 : Math.sin(clock * blob.fy + blob.ph * 1.3) * 0.05;
      const ripple = still ? 1 : 1 + look.ripple * 0.4 * Math.sin(clock * 6.5 + i * 1.4);
      const swell = 1 + local * expressiveness * 0.65 * ripple + (still ? 0 : look.breathe * 0.6 * Math.sin(clock * 2.2 + blob.ph));
      const lift = local * expressiveness * 0.14;
      const tx = ((home + driftX) / blob.w) * 100;
      const ty = (-(driftY + lift) / blob.h) * 100;
      write(el, 3 + i * 2, 'transform', `translate3d(${fixed(tx)}%, ${fixed(ty)}%, 0) scale(${fixed(1 + (swell - 1) * 0.6)}, ${fixed(swell)})`);
      // Thinking: a band of light travels across the blobs.
      const sheen = still ? 0 : 0.5 - 0.5 * Math.cos(clock * 2.4 - home * 7);
      write(el, 4 + i * 2, 'opacity', fixed(blob.alpha * (1 - look.shimmer * 0.55 * (1 - sheen))));
    });
    const floorIndex = 3 + BLOBS.length * 2;
    write(floor, floorIndex, 'transform', `scale(${fixed(0.9 + level * 0.25 * expressiveness)}, ${fixed(0.55 + level * (0.5 + 0.7 * expressiveness))})`);
    write(floor, floorIndex + 1, 'opacity', fixed(Math.min(1, 0.32 + 0.6 * level)));
    const text = fixed(level);
    if (last[floorIndex + 2] !== text) {
      last[floorIndex + 2] = text;
      setVar('--mk-voice-aura-level', text);
    }
  };

  /** Jump straight to the target (reduced motion, or nothing on screen to ease). */
  const settle = () => {
    drawn = target;
    blobLevels.fill(target);
    Object.assign(look, LOOKS[state]);
  };

  const sample = (dt: number) => {
    if (!link) return;
    const { analyser, buffer, bytes } = link;
    let sum = 0;
    if (bytes) {
      analyser.getByteTimeDomainData(bytes);
      for (let i = 0; i < bytes.length; i++) {
        const v = (bytes[i]! - 128) / 128;
        sum += v * v;
      }
      sum /= bytes.length;
    } else {
      analyser.getFloatTimeDomainData(buffer);
      for (let i = 0; i < buffer.length; i++) sum += buffer[i]! * buffer[i]!;
      sum /= buffer.length;
    }
    // RMS in dB: −58 dB (room) → 0, −16 dB (a loud voice) → 1; smoothed so syllables read as bursts.
    const db = 10 * Math.log10(sum + 1e-12);
    const next = clamp((db + 58) / 42, 0, 1);
    audioLevel += (next - audioLevel) * ease(dt, next > audioLevel ? 0.7 : 0.16);
    target = audioLevel;
  };

  const frame = (dt: number) => {
    sample(dt);
    if (still) settle();
    else {
      drawn += (target - drawn) * ease(dt, target > drawn ? ATTACK : RELEASE);
      if (Math.abs(target - drawn) < 1e-4) drawn = target;
      const goal = LOOKS[state];
      const k = ease(dt, LOOK_RATE);
      for (const key of LOOK_KEYS) look[key] += (goal[key] - look[key]) * k;
      BLOBS.forEach((blob, i) => {
        // The centre answers first: the swell spreads outward.
        blobLevels[i]! += (drawn - blobLevels[i]!) * ease(dt, 0.5 - Math.abs(blob.x) * 0.6);
      });
      clock += (dt / 60) * speed * look.tempo * (1 + drawn * (0.6 + 2.4 * expressiveness));
    }
    render();
    if (!wanted()) sync();
  };

  // ── The loop: on while there is something to draw on screen.
  let onScreen = true;
  let stopTick: (() => void) | null = null;
  let presenceTween: gsap.core.Tween | null = null;
  const pageHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
  const wanted = () => {
    if (scope.disposed || !onScreen || pageHidden()) return false;
    if (link) return true;
    if (still) return false;
    return visible || motion.presence > 0.001 || Boolean(presenceTween?.isActive());
  };
  const sync = () => {
    if (wanted()) stopTick ??= subscribe(frame);
    else if (stopTick) {
      stopTick();
      stopTick = null;
      // Falling asleep: the last state (a finished exit) is drawn.
      render();
    }
  };
  /** After a change: the loop picks it up, or (asleep) it is drawn at once. */
  const refresh = () => {
    sync();
    if (!stopTick) {
      settle();
      render();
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
  scope.on(document, 'visibilitychange', () => sync());
  if (motionQuery) {
    scope.on(motionQuery as unknown as EventTarget, 'change', () => {
      still = motionQuery.matches;
      if (still) {
        presenceTween?.kill();
        presenceTween = null;
        motion.presence = visible ? 1 : 0;
      }
      refresh();
    });
  }

  // ── Presence: rises out of the bottom with blur, sinks back.
  const present = (on: boolean) => {
    visible = on;
    presenceTween?.kill();
    presenceTween = null;
    if (still) {
      motion.presence = on ? 1 : 0;
      refresh();
      return;
    }
    presenceTween = gsap.to(motion, {
      presence: on ? 1 : 0,
      duration: on ? SHOW : HIDE,
      ease: on ? EASE.pop : EASE.blurAway,
      onComplete: () => {
        presenceTween = null;
        sync();
      },
    });
    sync();
  };
  scope.add(() => {
    presenceTween?.kill();
    presenceTween = null;
  });

  const emit = (type: string, detail: unknown) => root.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));

  const setState = (next: VoiceAuraState) => {
    if (!VOICE_AURA_STATES.includes(next) || next === state) return;
    const previous = state;
    state = next;
    root.setAttribute('data-mk-state', next);
    refresh();
    emit('mk:state', { state: next, previous });
  };
  const setLevel = (level: number) => {
    target = clamp(finite(Number(level), 0), 0, 1);
    refresh();
  };

  // ── Audio.
  const disconnect = () => {
    request++;
    if (!link) return;
    const current = link;
    link = null;
    current.release();
    audioLevel = 0;
    target = 0;
    emit('mk:audio', { connected: false, kind: null });
    refresh();
  };
  scope.add(disconnect);

  const attach = (analyser: AnalyserNode, kind: Link['kind'], release: () => void) => {
    const float = typeof analyser.getFloatTimeDomainData === 'function';
    link = {
      analyser,
      kind,
      release,
      buffer: new Float32Array(new ArrayBuffer(float ? analyser.fftSize * 4 : 0)),
      bytes: float ? null : new Uint8Array(new ArrayBuffer(analyser.fftSize)),
    };
    audioLevel = 0;
    emit('mk:audio', { connected: true, kind });
    sync();
  };

  const connect = async (stream: MediaStream, { stopTracks: own = false }: VoiceAuraConnectOptions = {}) => {
    disconnect();
    const mine = request;
    const Context = audioContextClass();
    if (!Context || scope.disposed || !stream) {
      if (own && stream) stopTracks(stream);
      return;
    }
    const context = new Context();
    // Not awaited: a context waiting for a gesture still connects and wakes up later.
    if (context.state === 'suspended') void context.resume().catch(() => {});
    if (scope.disposed || mine !== request) {
      void context.close().catch(() => {});
      if (own) stopTracks(stream);
      return;
    }
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    const input = context.createMediaStreamSource(stream);
    input.connect(analyser);
    attach(analyser, 'stream', () => {
      try {
        input.disconnect();
        analyser.disconnect();
      } catch {
        // Already disconnected.
      }
      void context.close().catch(() => {});
      if (own) stopTracks(stream);
    });
  };

  const connectElement = async (media: HTMLMediaElement) => {
    disconnect();
    const Context = audioContextClass();
    if (!Context || scope.disposed || !media) return;
    try {
      elementContext ??= new Context();
      if (elementContext.state === 'suspended') void elementContext.resume().catch(() => {});
      const context = elementContext;
      const source = mediaSources.get(media) ?? context.createMediaElementSource(media);
      mediaSources.set(media, source);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source.disconnect();
      source.connect(analyser);
      // The element must still be heard.
      source.connect(context.destination);
      attach(analyser, 'element', () => {
        try {
          source.disconnect(analyser);
          analyser.disconnect();
        } catch {
          // Already disconnected.
        }
      });
    } catch (error) {
      emit('mk:error', { error });
    }
  };

  const connectMicrophone = async (constraints: MediaTrackConstraints | boolean = true) => {
    try {
      const devices = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices;
      if (!devices?.getUserMedia) throw new Error('voice-aura: no microphone API');
      const stream = await devices.getUserMedia({ audio: constraints });
      if (scope.disposed) {
        stopTracks(stream);
        return stream;
      }
      await connect(stream, { stopTracks: true });
      return stream;
    } catch (error) {
      if (!scope.disposed) emit('mk:error', { error });
      throw error;
    }
  };

  const set = (next: VoiceAuraOptions) => {
    if ('speed' in next) speed = clamp(finite(next.speed, 1), 0, 4);
    if ('expressiveness' in next) expressiveness = clamp(finite(next.expressiveness, 0.6), 0, 1);
    if ('intensity' in next) intensity = clamp(finite(next.intensity, 1), 0, 1);
    if ('height' in next) applyHeight(next.height);
    if ('colors' in next) applyColors(next.colors);
    if ('level' in next && next.level !== undefined) target = clamp(finite(Number(next.level), 0), 0, 1);
    if (next.state !== undefined) setState(next.state);
    if (next.visible !== undefined && next.visible !== visible) present(next.visible);
    refresh();
  };

  // First paint: the field at rest (hidden unless reduced), then it rises.
  render();
  scope.attr(root, 'data-mk-ready', '');
  if (visible && !still) present(true);
  else refresh();

  return {
    setState,
    get state() {
      return state;
    },
    setLevel,
    get level() {
      return target;
    },
    set,
    show: () => present(true),
    hide: () => present(false),
    get visible() {
      return visible;
    },
    connect,
    connectMicrophone,
    connectElement,
    disconnect,
    get connected() {
      return link !== null;
    },
    destroy: () => scope.dispose(),
  };
}
