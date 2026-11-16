import type { AiMascotInstance } from '@yewdiel21/motion-kit';

export type MascotState = AiMascotInstance['state'];

export const STATES: ReadonlyArray<{ value: MascotState; label: string }> = [
  { value: 'idle', label: 'Reposo' },
  { value: 'listening', label: 'Escucha' },
  { value: 'thinking', label: 'Piensa' },
  { value: 'typing', label: 'Escribe' },
  { value: 'speaking', label: 'Habla' },
  { value: 'happy', label: 'Feliz' },
  { value: 'error', label: 'Error' },
  { value: 'sleeping', label: 'Duerme' },
];

/** What the pill of the stage says (and assistive tech hears). */
export const STATUS: Record<MascotState, string> = {
  idle: 'En reposo',
  listening: 'Te escucha',
  thinking: 'Pensando',
  typing: 'Escribiendo',
  speaking: 'Hablando',
  happy: 'Contenta',
  error: 'Algo falló',
  sleeping: 'Dormida',
};

/** The assistant card's line under its name. */
export const PRESENCE: Partial<Record<MascotState, string>> = {
  listening: 'Te escucha',
  thinking: 'Pensando…',
  typing: 'Escribiendo…',
  speaking: 'Respondiendo',
  happy: '¡Listo!',
  error: 'Escribe algo primero',
};

export const ONLINE = 'En línea';

/** The palettes the select offers (Spanish names). */
export const PALETTES: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'aurora', label: 'Aurora' },
  { value: 'candy', label: 'Caramelo' },
  { value: 'citrus', label: 'Cítrico' },
  { value: 'ocean', label: 'Océano' },
  { value: 'ember', label: 'Brasa' },
  { value: 'theme', label: 'Tema' },
];

export const SIZES = [32, 40, 48, 56];

export const GREETING = '¿Te ayudo con algo?';

/** The card is never empty: the first thing in it is the assistant's hello. */
export const HELLO = 'Hola. Pregúntame algo y verás cómo lo piensa.';

/** Ready-made questions: the field starts with one, so a single click runs the whole turn. */
export const QUESTIONS = ['¿Qué tengo pendiente hoy?', 'Resume mi última nota', 'Recuérdame llamar a Ana'];

/** Fictional replies, in turn. */
export const REPLIES = [
  'Dos cosas: la revisión de las 9 y enviar el presupuesto.',
  'Tu nota dice que el viernes se cierra el diseño del menú.',
  'Hecho. Te aviso mañana a las 10 para llamar a Ana.',
];
