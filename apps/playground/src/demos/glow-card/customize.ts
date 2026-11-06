import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'glowColor', type: 'string', default: '#ffffff', description: 'Color de la luz (por defecto la tinta del tema: clara en oscuro; acento hacia la tinta en claro).', control: { kind: 'color' }, css: '--mk-glow-color' },
    { name: 'size', type: 'number', default: 320, description: 'Radio de la luz.', control: { kind: 'range', min: 120, max: 640, step: 20, unit: 'px' }, css: '--mk-glow-size' },
    { name: 'intensity', type: 'number', default: 1, description: 'Fuerza de las dos luces, de 0 a 1.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, css: '--mk-glow-intensity' },
    { name: 'borderWidth', type: 'number', default: 1.5, description: 'Grosor del borde iluminado.', control: { kind: 'range', min: 1, max: 4, step: 0.5, unit: 'px' }, css: '--mk-glow-border-width' },
    { name: 'radius', type: 'number', default: 24, description: 'Radio de las esquinas de la tarjeta.', control: { kind: 'range', min: 12, max: 32, step: 2, unit: 'px' }, css: '--mk-glow-radius' },
    { name: 'proximity', type: 'number', default: 160, description: 'Distancia a la que el borde de una tarjeta empieza a iluminarse.', control: { kind: 'range', min: 0, max: 400, step: 10, unit: 'px' }, attr: 'proximity' },
    { name: 'fill', type: 'boolean', default: true, description: 'Luz suave dentro de la tarjeta; sin ella solo se ilumina el borde.', control: { kind: 'toggle' } },
    { name: 'background', type: 'string', default: '#050505', description: 'Superficie de la tarjeta (por defecto --mk-surface-1).', control: { kind: 'color' }, css: '--mk-glow-bg' },
    { name: 'lineColor', type: 'string', default: '#242424', description: 'Filo de la tarjeta en reposo (por defecto --mk-outline-soft).', control: { kind: 'color' }, css: '--mk-glow-line' },
    { name: 'group', type: 'boolean', default: false, description: 'Modo contenedor: la luz recorre las tarjetas de dentro por proximidad.' },
    { name: 'selector', type: 'string', default: '.mk-glow-card, [data-mk-glow-card]', description: 'Qué elementos son tarjetas dentro del grupo: sirve para tarjetas que ya existen.' },
    { name: 'as', type: '"div" | "a" | "button" | "article" | "section" | "li"', default: 'div', description: 'Elemento que se renderiza.' },
    { name: 'unstyled', type: 'boolean', default: false, description: 'Solo la luz, sin el aspecto de tarjeta del kit.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
    { name: 'children', type: 'ReactNode', default: null, description: 'Contenido de la tarjeta, o las tarjetas del grupo.' },
  ],
};

export default spec;
