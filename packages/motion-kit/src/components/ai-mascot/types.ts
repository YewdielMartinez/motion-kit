/* AiMascot: what both characters (the jelly and the blob) share: states, options, instance, names. */

export type AiMascotState = 'idle' | 'listening' | 'thinking' | 'typing' | 'speaking' | 'happy' | 'error' | 'sleeping';

export type AiMascotLabels = Partial<Record<AiMascotState, string>>;

/** `jelly`: a living piece of gelatin (default). `blob`: the soft mochi with ears the kit shipped first. */
export type AiMascotCharacter = 'jelly' | 'blob';

/** Named colour sets. Each has its own tuning for light and dark; `theme` follows the chart tokens of the theme. */
export type AiMascotPalette = 'aurora' | 'candy' | 'citrus' | 'ocean' | 'ember' | 'theme';

export interface AiMascotOptions {
  /** Default 'idle'. */
  state?: AiMascotState;
  /** The voice's level, 0…1 (default 0). Moves `listening` and `speaking`. */
  level?: number;
  /** Width and height in px. Default: the CSS size (--mk-ai-mascot-size, 96 px). */
  size?: number | null;
  /** Which character to draw (default 'jelly'). Changes live: the state and the level carry over. */
  character?: AiMascotCharacter;
  /** A named palette (default 'aurora' for the jelly, the theme's chart colours for the blob). null = back to the default. */
  palette?: AiMascotPalette | null;
  /** Up to three CSS colours for the body; they win over `palette`. null = back to the palette. */
  colors?: string[] | null;
  /** A button that reacts to press, click and keyboard (default false: role="img"). */
  interactive?: boolean;
  /** The eyes follow the pointer in idle and listening (default true; never on touch). */
  follow?: boolean;
  /** Natural random blinks (default true). */
  blink?: boolean;
  /** How much the jelly jiggles, 0…2 (default 1; 0 = a still body). Jelly only. */
  wobble?: number;
  /** Intensity of the halo and of the light inside, 0…2 (default 1). Jelly only. */
  glow?: number;
  /** Tempo of its life (breathing, drifting light, blinks), 0.25…3 (default 1). Jelly only. */
  speed?: number;
  /** The accessible name of each state (default in Spanish). */
  labels?: AiMascotLabels;
  /** It was pressed, clicked or activated with the keyboard (or poke() was called). */
  onPoke?: () => void;
  onStateChange?: (state: AiMascotState, previous: AiMascotState) => void;
}

export interface AiMascotInstance {
  /** Change state; the running pose retargets, it never restarts. */
  setState(state: AiMascotState): void;
  readonly state: AiMascotState;
  /** The level it follows, 0…1. Fine to call every frame. */
  setLevel(level: number): void;
  readonly level: number;
  /** The reaction to a press: a jiggle, a hop and a smile. Fires onPoke and mk:poke. */
  poke(): void;
  /** Change any option live. */
  set(options: AiMascotOptions): void;
  readonly character: AiMascotCharacter;
  destroy(): void;
}

export const AI_MASCOT_STATES: readonly AiMascotState[] = ['idle', 'listening', 'thinking', 'typing', 'speaking', 'happy', 'error', 'sleeping'];
export const AI_MASCOT_CHARACTERS: readonly AiMascotCharacter[] = ['jelly', 'blob'];
export const AI_MASCOT_PALETTES: readonly AiMascotPalette[] = ['aurora', 'candy', 'citrus', 'ocean', 'ember', 'theme'];

export const LABELS: Record<AiMascotState, string> = {
  idle: 'Asistente en reposo',
  listening: 'Asistente escuchando',
  thinking: 'Asistente pensando',
  typing: 'Asistente escribiendo',
  speaking: 'Asistente hablando',
  happy: 'Asistente contento',
  error: 'Asistente con un problema',
  sleeping: 'Asistente dormido',
};

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const finite = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
