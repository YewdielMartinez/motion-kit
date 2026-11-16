import type { CustomizeSpec } from '../../lib/customize';

const VARIANTS = ['blobs', 'aurora', 'mesh', 'dots', 'grid', 'plain'];
const PRESETS = ['none', 'calm', 'vivid', 'night', 'paper', 'studio'];

/*
 * Vanilla: an <mk-chat-background> takes `attr` values as attributes and changes live (no rebuild).
 * React: the demo passes the same values as props. Colours are CSS variables, set on the demo's box,
 * so they reach the background in both.
 */
const spec: CustomizeSpec = {
  props: [
    { name: 'variant', type: '"blobs" | "aurora" | "mesh" | "dots" | "grid" | "plain"', default: 'blobs', description: 'Aspecto del fondo: manchas orbitando, auroras, malla de degradados, puntos, cuadrícula o superficie tonal.', control: { kind: 'select', options: VARIANTS }, attr: 'variant' },
    { name: 'preset', type: '"calm" | "vivid" | "night" | "paper" | "studio"', default: 'none', description: 'Combinación con nombre que fija varias opciones a la vez; cualquier opción que des tú manda sobre ella.', control: { kind: 'select', options: PRESETS }, attr: 'preset' },
    { name: 'energy', type: 'number', default: 0, description: 'Energía 0…1 (la del micrófono): acelera el movimiento y sube la opacidad. El estado ocupado llega a 1.6.', control: { kind: 'range', min: 0, max: 1.6, step: 0.05 }, attr: 'energy' },
    { name: 'blobs', type: 'number', default: 2, description: 'Capas: manchas, bandas, puntos o brillos (2 a 5). Sin valor, cada variante usa el suyo.', control: { kind: 'range', min: 2, max: 5, step: 1 }, attr: 'blobs' },
    { name: 'size', type: 'number', default: 800, description: 'Diámetro de una mancha en px; las demás variantes crecen con él.', control: { kind: 'range', min: 300, max: 1400, step: 50, unit: 'px' }, attr: 'size' },
    { name: 'blur', type: 'number', default: 1, description: 'Suavidad del borde: 0 nítido, 1 todo lo suave que puede ser (el aspecto de siempre). No usa filtros: es la caída del degradado.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'blur' },
    { name: 'intensity', type: 'number', default: 1, description: 'Multiplica la opacidad de las capas (0 a 2).', control: { kind: 'range', min: 0, max: 2, step: 0.05 }, attr: 'intensity' },
    { name: 'speed', type: 'number', default: 1, description: 'Velocidad del movimiento, independiente de la energía (0 a 4; 0 lo detiene).', control: { kind: 'range', min: 0, max: 4, step: 0.1, unit: '×' }, attr: 'speed' },
    { name: 'grain', type: 'boolean', default: true, description: 'Grano encima del fondo.', control: { kind: 'toggle' }, attr: 'grain' },
    { name: 'grainStrength', type: 'number', default: 0.3, description: 'Opacidad del grano (0 a 1).', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'grain-strength' },
    { name: 'interactive', type: 'boolean', default: false, description: 'La composición se inclina con suavidad hacia el puntero (el contenedor del fondo lo escucha).', control: { kind: 'toggle' }, attr: 'interactive' },
    { name: 'paused', type: 'boolean', default: false, description: 'Detiene el movimiento; la composición se queda como está. También se pausa solo fuera de pantalla y con la pestaña oculta.', control: { kind: 'toggle' }, attr: 'paused' },
    { name: 'colors', type: 'string[] | string', default: '', description: 'De una a cuatro colores CSS, en un array o separados por comas: «#6750a4, rgb(255 180 169)». Sin valor, los del tema.', control: { kind: 'text' }, attr: 'colors' },
    { name: 'color1', type: 'string', default: '#ffffff', description: 'Primer color (por defecto --md-sys-color-primary-container). Variable --mk-chat-blob-1.', control: { kind: 'color' }, css: '--mk-chat-blob-1' },
    { name: 'color2', type: 'string', default: '#181818', description: 'Segundo color (por defecto --md-sys-color-tertiary-container). Variable --mk-chat-blob-2.', control: { kind: 'color' }, css: '--mk-chat-blob-2' },
    { name: 'color3', type: 'string', default: '#ffffff', description: 'Tercer color, para la tercera capa (por defecto repite el primero). Variable --mk-chat-blob-3.', control: { kind: 'color' }, css: '--mk-chat-blob-3' },
    { name: 'color4', type: 'string', default: '#181818', description: 'Cuarto color (por defecto repite el segundo). Variable --mk-chat-blob-4.', control: { kind: 'color' }, css: '--mk-chat-blob-4' },
    { name: 'backgroundColor', type: 'string', default: '#000000', description: 'Color bajo las capas (por defecto ninguno: se ve el de la superficie). Opción background o variable --mk-chat-background-color.', control: { kind: 'color' }, css: '--mk-chat-background-color' },
    { name: 'saturate', type: 'number', default: 150, description: 'Saturación de las capas, en %. Variable --mk-chat-saturate.', control: { kind: 'range', min: 60, max: 260, step: 10, unit: '%' }, css: '--mk-chat-saturate' },
    { name: 'lean', type: 'number', default: 28, description: 'Cuánto se inclina hacia el puntero con interactive, en px. Variable --mk-chat-lean.', control: { kind: 'range', min: 0, max: 80, step: 2, unit: 'px' }, css: '--mk-chat-lean' },
    { name: 'patternGap', type: 'number', default: 22, description: 'Separación de los puntos y la cuadrícula. Variable --mk-chat-pattern-gap.', control: { kind: 'range', min: 12, max: 48, step: 2, unit: 'px' }, css: '--mk-chat-pattern-gap' },
    { name: 'scale', type: 'number', default: 1, description: 'Escala extra de las capas; el estado ocupado la lleva a 1.8.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz del fondo.' },
  ],
};

export default spec;
