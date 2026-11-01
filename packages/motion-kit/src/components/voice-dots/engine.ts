import { registerMotion } from '../../core/gsap';
import { whileVisible } from '../../core/loop';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

/*
 * Voice dots: four dots that show a voice conversation, like an assistant's.
 * Idle, they breathe one after another. Listening, each dot stretches into a
 * pill with its band of the voice (from a microphone or a playing element
 * through an AnalyserNode, or levels the app gives), springing up fast and
 * settling slower so syllables read as a bounce. Thinking, they gather into a
 * ring and orbit. Speaking, they ride a travelling wave (with the playing
 * audio's level when there is one). Every change of state flows from where the
 * dots are, so nothing jumps; the frame loop only runs while the dots are on
 * screen. Monochrome (the text colour) by default, or the chart colours. A
 * status line says the state to assistive tech; with reduced motion the dots
 * stay still and only their colour and the status change.
 */

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface VoiceDotsOptions {
  /** Default 'idle'. */
  state?: VoiceState;
  /** Dots (default 4, 3…6). */
  count?: number;
  /** The chart colours instead of the text colour. */
  colorful?: boolean;
  /** Dot size in px (default 12). */
  size?: number;
  /** The status text for each state. */
  labels?: Partial<Record<VoiceState, string>>;
}

export interface VoiceDotsInstance extends Instance {
  setState(state: VoiceState): void;
  readonly state: VoiceState;
  /** The voice's level, 0…1: one for all dots or one per dot (from your own analysis). */
  setLevel(level: number | number[]): void;
  /** Follow a microphone stream or a playing <audio>/<video>; resolves to a function that stops following. */
  listen(source: MediaStream | HTMLMediaElement): Promise<() => void>;
  /** Stop following the audio (the state stays). */
  stop(): void;
}

const LABELS: Record<VoiceState, string> = { idle: 'Asistente en espera', listening: 'Escuchando…', thinking: 'Pensando…', speaking: 'Hablando…' };
const STATES: VoiceState[] = ['idle', 'listening', 'thinking', 'speaking'];
/** One AudioContext source per media element: the platform allows only one. */
const mediaSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
let audio: AudioContext | null = null;

export function createVoiceDots(root: HTMLElement | null, options: VoiceDotsOptions = {}): VoiceDotsInstance {
  if (!root) return inert({ setState() {}, state: 'idle' as VoiceState, setLevel() {}, listen: async () => () => {}, stop() {} });
  registerMotion();
  const scope = createScope();
  const count = Math.max(3, Math.min(6, Math.round(options.count ?? 4)));
  const size = Math.max(4, options.size ?? 12);
  const labels = { ...LABELS, ...options.labels };
  let state: VoiceState = STATES.includes(options.state as VoiceState) ? options.state! : 'idle';

  const row = document.createElement('span');
  row.dataset.mkVoiceRow = '';
  row.setAttribute('aria-hidden', 'true');
  const dots = Array.from({ length: count }, (_, i) => {
    const dot = document.createElement('span');
    dot.dataset.mkVoiceDot = String(i + 1);
    row.append(dot);
    return dot;
  });
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  root.append(row, status);
  scope.add(() => {
    row.remove();
    status.remove();
  });
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-state', state);
  if (options.colorful) scope.attr(root, 'data-mk-colorful', '');
  root.style.setProperty('--mk-voice-size', `${size}px`);
  scope.add(() => {
    root.style.removeProperty('--mk-voice-size');
    if (!root.getAttribute('style')) root.removeAttribute('style');
  });

  // Per dot: what is drawn (height, x, y) and the level it follows.
  const drawn = dots.map(() => ({ h: size, x: 0, y: 0, vh: 0 }));
  const levels = dots.map(() => 0);
  let time = 0;
  const gap = size * 0.9;
  const home = (i: number) => (i - (count - 1) / 2) * (size + gap);

  const draw = () => {
    dots.forEach((dot, i) => {
      const d = drawn[i]!;
      dot.style.height = `${d.h.toFixed(2)}px`;
      dot.style.transform = `translate(${d.x.toFixed(2)}px, ${d.y.toFixed(2)}px)`;
    });
  };
  const still = () => {
    dots.forEach((_, i) => Object.assign(drawn[i]!, { h: size, x: 0, y: 0, vh: 0 }));
    draw();
  };

  let analyser: AnalyserNode | null = null;
  let bins: Uint8Array<ArrayBuffer> | null = null;
  let release: (() => void) | null = null;
  let listening = 0;
  /** The voice's bands (about 120 Hz – 3 kHz) into one level per dot. */
  const sample = () => {
    if (!analyser || !bins) return;
    analyser.getByteFrequencyData(bins);
    const hz = (audio?.sampleRate ?? 48000) / 2 / bins.length;
    const low = Math.max(1, Math.floor(120 / hz));
    const high = Math.min(bins.length - 1, Math.ceil(3000 / hz));
    const span = (high - low) / count;
    for (let i = 0; i < count; i++) {
      let sum = 0;
      const from = Math.floor(low + span * i);
      const to = Math.max(from + 1, Math.floor(low + span * (i + 1)));
      for (let k = from; k < to; k++) sum += bins[k]!;
      // Higher bands are quieter in a voice: they get a lift.
      levels[i] = Math.min(1, (sum / (to - from) / 255) * (1.4 + i * 0.35));
    }
  };

  const tick = (dt: number) => {
    if (reduced()) return;
    time += dt / 60;
    sample();
    const k = 1 - Math.exp(-dt * 0.35);
    dots.forEach((_, i) => {
      const d = drawn[i]!;
      let h = size;
      let x = 0;
      let y = 0;
      if (state === 'idle') {
        h = size * (1 + 0.18 * Math.max(0, Math.sin(time * 3.2 - i * 0.7)));
        y = -2 * Math.max(0, Math.sin(time * 3.2 - i * 0.7));
      } else if (state === 'listening') {
        h = size + levels[i]! * size * 3.2;
      } else if (state === 'thinking') {
        // A ring around the middle, turning.
        const angle = time * 4 + (i / count) * Math.PI * 2;
        const ring = size * 1.2;
        x = Math.cos(angle) * ring - home(i);
        y = Math.sin(angle) * ring;
      } else {
        const wave = 0.5 + 0.5 * Math.sin(time * 9 - i * 0.9);
        const voice = analyser ? levels[i]! : 0.55;
        h = size + wave * voice * size * 2.4;
      }
      // Height on a spring that rises fast and falls slower (a bounce per syllable); position eases.
      const stiffness = h > d.h ? 0.5 : 0.18;
      d.vh = (d.vh + (h - d.h) * stiffness) * 0.6;
      d.h = Math.max(size * 0.8, d.h + d.vh * dt);
      d.x += (x - d.x) * k;
      d.y += (y - d.y) * k;
    });
    draw();
  };
  const stopLoop = whileVisible(root, tick);
  scope.add(stopLoop);

  const stop = () => {
    listening++;
    release?.();
    release = null;
    analyser = null;
    bins = null;
    levels.fill(0);
  };
  scope.add(stop);

  const setState = (next: VoiceState) => {
    if (!STATES.includes(next)) return;
    state = next;
    root.setAttribute('data-mk-state', next);
    status.textContent = next === 'idle' ? '' : labels[next];
    if (reduced()) still();
    root.dispatchEvent(new CustomEvent('mk:state', { bubbles: true, detail: { state: next } }));
  };

  draw();
  if (state !== 'idle') status.textContent = labels[state];

  return {
    setState,
    get state() {
      return state;
    },
    setLevel(level) {
      const list = Array.isArray(level) ? level : dots.map(() => level);
      dots.forEach((_, i) => {
        const value = Number(list[i % Math.max(1, list.length)]);
        levels[i] = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
      });
    },
    async listen(source) {
      stop();
      const request = listening;
      const Context = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context || scope.disposed) return () => {};
      audio ??= new Context();
      if (audio.state === 'suspended') await audio.resume().catch(() => {});
      if (scope.disposed || request !== listening) return () => {};
      const node = audio.createAnalyser();
      node.fftSize = 256;
      node.smoothingTimeConstant = 0.55;
      let input: AudioNode;
      if (source instanceof HTMLMediaElement) {
        const existing = mediaSources.get(source) ?? audio.createMediaElementSource(source);
        mediaSources.set(source, existing);
        // Followed before: its direct line to the speakers goes, the analyser's takes over.
        existing.disconnect();
        input = existing;
        // A playing element must still be heard.
        node.connect(audio.destination);
      } else input = audio.createMediaStreamSource(source);
      input.connect(node);
      analyser = node;
      bins = new Uint8Array(new ArrayBuffer(node.frequencyBinCount));
      const mine = () => {
        try {
          input.disconnect(node);
          node.disconnect();
        } catch {
          // Already disconnected.
        }
        // The element keeps playing through the speakers.
        if (source instanceof HTMLMediaElement && audio) input.connect(audio.destination);
      };
      release = mine;
      return () => {
        if (release === mine) stop();
      };
    },
    stop,
    destroy: () => scope.dispose(),
  };
}
