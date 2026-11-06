/** Content of the glow-card bento (shared by the React and the vanilla demo). */
export interface Plan {
  value: string;
  name: string;
  price: string;
  note: string;
  features?: string[];
}

export const PLANS: Plan[] = [
  { value: 'estudio', name: 'Estudio', price: '24 €', note: 'al mes, por persona', features: ['Proyectos ilimitados', 'Temas y tokens propios', 'Soporte en 24 horas'] },
  { value: 'libre', name: 'Libre', price: '0 €', note: 'para probar' },
  { value: 'equipo', name: 'Equipo', price: '58 €', note: 'hasta 10 personas' },
];

export const PERIODS = ['7 días', '30 días', '90 días'];

export interface Stat {
  value: string;
  label: string;
  /** One figure per period. */
  figures: string[];
}

export const STATS: Stat[] = [
  { value: 'uptime', label: 'Disponibilidad', figures: ['99,99 %', '99,98 %', '99,95 %'] },
  { value: 'latency', label: 'Latencia media', figures: ['38 ms', '42 ms', '47 ms'] },
];

/** The plan and the period the demo starts with. */
export const START_PLAN = 'estudio';
export const START_PERIOD = 1;
