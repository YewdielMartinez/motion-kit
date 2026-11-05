import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'items', type: 'MagnifyDockItem[]', default: null, description: 'Apps del dock: label, icon (Material Symbols), value, href, open, disabled, tile, color o separator.' },
    { name: 'position', type: '"bottom" | "left" | "right"', default: 'bottom', description: 'Borde de la pantalla: abajo es horizontal; izquierda y derecha, vertical.', control: { kind: 'select', options: ['bottom', 'left', 'right'] }, attr: 'position' },
    { name: 'magnification', type: 'number', default: 1.8, description: 'Tamaño del icono bajo el puntero, en veces el tamaño base.', control: { kind: 'range', min: 1, max: 3, step: 0.1, unit: '×' }, attr: 'magnification' },
    { name: 'distance', type: 'number', default: 140, description: 'Alcance del aumento en px, de centro a centro (caída en coseno).', control: { kind: 'range', min: 60, max: 300, step: 10, unit: 'px' }, attr: 'distance' },
    { name: 'baseSize', type: 'number', default: 48, description: 'Tamaño de cada icono en reposo.', control: { kind: 'range', min: 32, max: 72, step: 2, unit: 'px' }, css: '--mk-magnify-dock-size' },
    { name: 'gap', type: 'number', default: 6, description: 'Espacio entre iconos.', control: { kind: 'range', min: 0, max: 16, step: 1, unit: 'px' }, css: '--mk-magnify-dock-gap' },
    { name: 'panelPadding', type: 'number', default: 8, description: 'Relleno del estante alrededor de los iconos.', control: { kind: 'range', min: 4, max: 20, step: 1, unit: 'px' }, css: '--mk-magnify-dock-padding' },
    { name: 'radius', type: 'number', default: 24, description: 'Radio de las esquinas del estante.', control: { kind: 'range', min: 12, max: 32, step: 2, unit: 'px' }, css: '--mk-magnify-dock-radius' },
    { name: 'spring', type: 'number', default: 0.14, description: 'Segundos que tarda el aumento en seguir al puntero (0 = al instante).', control: { kind: 'range', min: 0, max: 0.6, step: 0.02, unit: 's' }, attr: 'spring' },
    { name: 'labelPosition', type: '"auto" | "top" | "bottom" | "left" | "right" | "none"', default: 'auto', description: 'Dónde aparece la etiqueta: hacia donde crecen los iconos, el lado contrario o ninguna.', control: { kind: 'select', options: ['auto', 'top', 'bottom', 'left', 'right', 'none'] }, attr: 'label-position' },
    { name: 'variant', type: '"glass" | "solid"', default: 'glass', description: 'Estante de cristal translúcido o superficie tonal opaca.', control: { kind: 'select', options: ['glass', 'solid'] }, attr: 'variant' },
    { name: 'indicator', type: 'boolean', default: true, description: 'Marca con un punto de acento las apps abiertas.', control: { kind: 'toggle' } },
    { name: 'bounce', type: 'boolean', default: true, description: 'Rebote de lanzamiento (dos saltos que decaen) al abrir una app cerrada.', control: { kind: 'toggle' } },
    { name: 'panelColor', type: 'string', default: '#121212', description: 'Color del estante (por defecto --mk-surface-3 al 62 %, translúcido).', control: { kind: 'color' }, css: '--mk-magnify-dock-panel' },
    { name: 'borderColor', type: 'string', default: '#2b2b2b', description: 'Filo del estante y de los separadores (por defecto --mk-text al 11 %).', control: { kind: 'color' }, css: '--mk-magnify-dock-border' },
    { name: 'tileColor', type: 'string', default: '#222222', description: 'Fondo de los iconos sin color propio (por defecto un degradado de --mk-surface-5 a --mk-surface-3).', control: { kind: 'color' }, css: '--mk-magnify-dock-tile' },
    { name: 'iconColor', type: 'string', default: '#ffffff', description: 'Color de los glifos sin color propio (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-magnify-dock-icon' },
    { name: 'indicatorColor', type: 'string', default: '#ffffff', description: 'Color del punto de app abierta (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-magnify-dock-dot' },
    { name: 'labelColor', type: 'string', default: '#dbdbdb', description: 'Fondo de la etiqueta (por defecto --mk-glass-inverse, el texto al 86 %).', control: { kind: 'color' }, css: '--mk-magnify-dock-label' },
    { name: 'labelTextColor', type: 'string', default: '#000000', description: 'Texto de la etiqueta (por defecto --mk-on-glass-inverse).', control: { kind: 'color' }, css: '--mk-magnify-dock-label-text' },
    { name: 'open', type: 'string[]', default: null, description: 'Apps abiertas (controlado). Sin él, el dock guarda las suyas desde defaultOpen.' },
    { name: 'defaultOpen', type: 'string[]', default: null, description: 'Apps abiertas al empezar.' },
    { name: 'label', type: 'string', default: 'Dock', description: 'Nombre accesible de la barra de herramientas.' },
    { name: 'openLabel', type: 'string', default: 'abierta', description: 'Texto que se añade al nombre accesible de una app abierta.' },
    { name: 'onSelect', type: '(detail: { value, label, index, launched, open }) => void', default: null, description: 'Al activar una app; launched indica si se acaba de abrir.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz del dock.' },
  ],
};

export default spec;
