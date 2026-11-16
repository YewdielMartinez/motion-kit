import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'placement', type: '"bottom-start" | "bottom-end" | "top-start" | "top-end" | "right-start" | …', default: 'bottom-start', description: 'Lado y alineación junto al botón; pasa al opuesto si no cabe (Menu.Root).', control: { kind: 'select', options: ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'right-start', 'left-start'] }, attr: 'placement' },
    { name: 'density', type: '"comfortable" | "compact"', default: 'comfortable', description: 'Altura de las opciones: 48 o 36 px (Menu.Content); cambia en vivo.', control: { kind: 'select', options: ['comfortable', 'compact'] }, attr: 'density' },
    { name: 'closeOnSelect', type: 'boolean', default: true, description: 'Cerrar el menú al elegir una opción (en HTML, keep-open lo desactiva).' },
    { name: 'variant', type: '"morph" | "liquid"', default: 'morph', description: 'Cómo crece desde el botón: recorte o líquido.' },
    { name: 'itemHeight', type: 'number', default: 48, description: 'Altura mínima de cada opción.', control: { kind: 'range', min: 28, max: 64, step: 2, unit: 'px' }, css: '--mk-menu-item-height' },
    { name: 'itemRadius', type: 'number', default: 20, description: 'Radio de la píldora de cada opción.', control: { kind: 'range', min: 0, max: 28, step: 2, unit: 'px' }, css: '--mk-menu-item-radius' },
    { name: 'itemPadding', type: 'number', default: 16, description: 'Relleno horizontal de las opciones.', control: { kind: 'range', min: 6, max: 28, step: 2, unit: 'px' }, css: '--mk-menu-item-padding' },
    { name: 'radius', type: 'number', default: 28, description: 'Radio de las esquinas del panel.', control: { kind: 'range', min: 0, max: 40, step: 2, unit: 'px' }, css: '--mk-menu-radius' },
    { name: 'padding', type: 'number', default: 8, description: 'Relleno del panel.', control: { kind: 'range', min: 0, max: 20, step: 2, unit: 'px' }, css: '--mk-menu-padding' },
    { name: 'minWidth', type: 'number', default: 220, description: 'Ancho mínimo del panel.', control: { kind: 'range', min: 140, max: 360, step: 10, unit: 'px' }, css: '--mk-menu-min-width' },
    { name: 'blur', type: 'number', default: 24, description: 'Desenfoque del cristal.', control: { kind: 'range', min: 0, max: 40, step: 2, unit: 'px' }, css: '--mk-menu-blur' },
    { name: 'background', type: 'string', default: '#121212', description: 'Superficie (por defecto --mk-surface-3 al 78 %, translúcida).', control: { kind: 'color' }, css: '--mk-menu-bg' },
    { name: 'textColor', type: 'string', default: '#ffffff', description: 'Texto de las opciones (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-menu-color' },
    { name: 'iconColor', type: 'string', default: '#a1a1a1', description: 'Iconos de las opciones (por defecto --mk-muted).', control: { kind: 'color' }, css: '--mk-menu-icon' },
    { name: 'focusColor', type: 'string', default: '#ffffff', description: 'Anillo de foco de la opción (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-menu-focus' },
    { name: 'dividerColor', type: 'string', default: '#242424', description: 'Línea de los separadores (por defecto --mk-outline-soft).', control: { kind: 'color' }, css: '--mk-menu-divider' },
    { name: 'onSelect', type: '(value: string, item: HTMLElement) => void', default: null, description: 'Al elegir una opción: su value (data-mk-value) o su texto. En HTML, el evento mk:select.' },
    { name: 'open', type: 'boolean', default: null, description: 'Abierto (controlado), con onOpenChange.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', default: null, description: 'Al abrirse o cerrarse.' },
  ],
};

export default spec;
