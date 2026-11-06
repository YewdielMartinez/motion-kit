import type { VoiceAuraState } from '@yewdiel21/motion-kit';

export const STATES: ReadonlyArray<{ value: VoiceAuraState; label: string }> = [
  { value: 'idle', label: 'Reposo' },
  { value: 'listening', label: 'Escucha' },
  { value: 'thinking', label: 'Piensa' },
  { value: 'speaking', label: 'Habla' },
];

/** What the status pill says (and assistive tech hears). */
export const STATUS: Record<VoiceAuraState, string> = {
  idle: 'En espera',
  listening: 'Escuchando',
  thinking: 'Pensando',
  speaking: 'Hablando',
};

export const LINES: Record<VoiceAuraState, string> = {
  idle: '¿En qué te ayudo hoy?',
  listening: 'Te escucho…',
  thinking: 'Revisando tu agenda…',
  speaking: 'Mañana a las 9 tienes la revisión con Ana. Te dejé la agenda lista.',
};

export const MIC_DENIED = 'No hay micrófono disponible';

/** The demo's second palette: the kit's chart colours (blue, violet, pink). */
export const SPECTRUM = ['var(--mk-chart-1, #3987e5)', 'var(--mk-chart-7, #9085e9)', 'var(--mk-chart-5, #e87ba4)'];

export const PALETTES = [
  { value: 'theme', label: 'Tema' },
  { value: 'spectrum', label: 'Espectro' },
] as const;
