import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'side', type: '"right" | "left" | "bottom"', default: 'right', description: 'Borde del que entra el panel (Drawer.Root; en la demo React, los botones de arriba).' },
    { name: 'size', type: '"sm" | "md" | "lg"', default: 'md', description: 'Ancho del panel lateral: 320, 400 o 560 px (abajo, 480, 640 u 800). Drawer.Content; cambia en vivo.', control: { kind: 'select', options: ['sm', 'md', 'lg'] }, attr: 'size' },
    { name: 'dividers', type: 'boolean', default: false, description: 'Línea fina bajo la cabecera y sobre el pie (Drawer.Content).', control: { kind: 'toggle' }, attr: 'dividers' },
    { name: 'closeLabel', type: 'string', default: 'Cerrar', description: 'Nombre accesible del botón de cerrar. En React va en labels.close.', control: { kind: 'text' }, attr: 'close-label' },
    { name: 'width', type: 'number', default: 400, description: 'Ancho del panel (--mk-drawer-width); sustituye al de size.', control: { kind: 'range', min: 280, max: 640, step: 10, unit: 'px' }, css: '--mk-drawer-width' },
    { name: 'inset', type: 'number', default: 8, description: 'Distancia del panel lateral a los bordes de la pantalla.', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-drawer-inset' },
    { name: 'radius', type: 'number', default: 40, description: 'Radio de las esquinas.', control: { kind: 'range', min: 0, max: 48, step: 2, unit: 'px' }, css: '--mk-drawer-radius' },
    { name: 'padding', type: 'number', default: 24, description: 'Relleno de cabecera, cuerpo y pie (--mk-dialog-padding).', control: { kind: 'range', min: 8, max: 40, step: 2, unit: 'px' }, css: '--mk-dialog-padding' },
    { name: 'scrimAmount', type: 'number', default: 32, description: 'Opacidad del velo.', control: { kind: 'range', min: 0, max: 80, step: 2, unit: '%' }, css: '--mk-dialog-scrim-amount' },
    { name: 'background', type: 'string', default: '#0c0c0c', description: 'Superficie del panel (por defecto --mk-surface-2).', control: { kind: 'color' }, css: '--mk-drawer-bg' },
    { name: 'textColor', type: 'string', default: '#ffffff', description: 'Texto del panel (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-dialog-color' },
    { name: 'dividerColor', type: 'string', default: '#242424', description: 'Color de las líneas con dividers (por defecto --mk-outline-soft).', control: { kind: 'color' }, css: '--mk-dialog-divider' },
    { name: 'open', type: 'boolean', default: null, description: 'Abierto (controlado), con onOpenChange; sin él, el panel guarda su estado (defaultOpen).' },
    { name: 'labels', type: '{ close?: string }', default: null, description: 'Textos accesibles del panel; cambian en vivo.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', default: null, description: 'Al abrirse o cerrarse.' },
  ],
};

export default spec;
