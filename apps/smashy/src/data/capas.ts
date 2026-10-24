export interface Capa {
  id: string;
  name: string;
  value: number;
  unit: string;
  image: string;
  /** Alto del WebP (todas las capas miden 1000 px de ancho y comparten escala). */
  height: number;
  /** Centro vertical, en % del escenario, con la burger armada. */
  stack: number;
  /** Centro vertical, en % del escenario, con la burger abierta (posición real en la foto). */
  spread: number;
}

// Las cinco capas salen de una sola foto (Alexander Startsev, Unsplash): misma luz y escala.
export const CAPAS: Capa[] = [
  { id: 'pan-arriba', name: 'Pan brioche', value: 12, unit: 'h de fermentación', image: '/img/capas/pan-arriba.webp', height: 326, stack: 30, spread: 9.2 },
  { id: 'cebolla', name: 'Cebolla blanca', value: 2, unit: 'aros crujientes', image: '/img/capas/cebolla.webp', height: 189, stack: 41, spread: 26.4 },
  { id: 'tomate', name: 'Tomate bola', value: 2, unit: 'rodajas gruesas', image: '/img/capas/tomate.webp', height: 363, stack: 45, spread: 39.5 },
  { id: 'carne-queso', name: 'Res + cheddar', value: 90, unit: 'g a 230 °C', image: '/img/capas/carne-queso.webp', height: 366, stack: 52, spread: 60.2 },
  { id: 'lechuga-base', name: 'Lechuga y base', value: 45, unit: 's en plancha', image: '/img/capas/lechuga-base.webp', height: 518, stack: 63, spread: 85.3 },
];
