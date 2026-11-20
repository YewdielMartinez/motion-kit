import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'variant', type: '"morph" | "liquid" | "sheet" | "drawer"', default: 'morph', description: 'Cómo se abre: crece desde el botón, líquido, hoja inferior o panel lateral (Dialog.Root).' },
    { name: 'placement', type: '"center" | "anchor" | "side"', default: 'center', description: 'Centrado, junto al botón o panel lateral a 8 px del borde.' },
    { name: 'size', type: '"sm" | "md" | "lg" | "xl"', default: 'md', description: 'Ancho: 360, 400, 640 o 960 px (Dialog.Content). El slider de ancho tiene prioridad.', control: { kind: 'select', options: ['sm', 'md', 'lg', 'xl'] }, attr: 'size' },
    { name: 'dividers', type: 'boolean', default: false, description: 'Línea fina bajo la cabecera y sobre el pie (Dialog.Content).', control: { kind: 'toggle' }, attr: 'dividers' },
    { name: 'closeLabel', type: 'string', default: 'Cerrar', description: 'Nombre accesible del botón de cerrar. En React va en labels.close junto a float y dock.', control: { kind: 'text' }, attr: 'close-label' },
    { name: 'width', type: 'number', default: 400, description: 'Ancho del diálogo (--mk-dialog-width); sustituye al de size.', control: { kind: 'range', min: 280, max: 800, step: 10, unit: 'px' }, css: '--mk-dialog-width' },
    { name: 'padding', type: 'number', default: 24, description: 'Relleno de cabecera, cuerpo y pie.', control: { kind: 'range', min: 8, max: 40, step: 2, unit: 'px' }, css: '--mk-dialog-padding' },
    { name: 'radius', type: 'number', default: 40, description: 'Radio de las esquinas.', control: { kind: 'range', min: 0, max: 48, step: 2, unit: 'px' }, css: '--mk-dialog-radius' },
    { name: 'titleSize', type: 'number', default: 24, description: 'Tamaño del título.', control: { kind: 'range', min: 16, max: 36, step: 1, unit: 'px' }, css: '--mk-dialog-title-size' },
    { name: 'closeSize', type: 'number', default: 40, description: 'Tamaño del botón de cerrar.', control: { kind: 'range', min: 32, max: 56, step: 2, unit: 'px' }, css: '--mk-dialog-close-size' },
    { name: 'backdropBlur', type: 'number', default: 4, description: 'Desenfoque de la página detrás del velo.', control: { kind: 'range', min: 0, max: 20, step: 1, unit: 'px' }, css: '--mk-dialog-backdrop-blur' },
    { name: 'scrimAmount', type: 'number', default: 32, description: 'Opacidad del velo.', control: { kind: 'range', min: 0, max: 80, step: 2, unit: '%' }, css: '--mk-dialog-scrim-amount' },
    { name: 'scrimColor', type: 'string', default: '#000000', description: 'Color del velo (por defecto --mk-scrim).', control: { kind: 'color' }, css: '--mk-dialog-scrim-color' },
    { name: 'background', type: 'string', default: '#0c0c0c', description: 'Superficie del diálogo (por defecto --mk-surface-2).', control: { kind: 'color' }, css: '--mk-dialog-bg' },
    { name: 'textColor', type: 'string', default: '#ffffff', description: 'Texto del diálogo (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-dialog-color' },
    { name: 'mutedColor', type: 'string', default: '#a1a1a1', description: 'Descripción y botón de cerrar (por defecto --mk-muted).', control: { kind: 'color' }, css: '--mk-dialog-muted' },
    { name: 'dividerColor', type: 'string', default: '#242424', description: 'Color de las líneas de dividers (por defecto --mk-outline-soft).', control: { kind: 'color' }, css: '--mk-dialog-divider' },
    { name: 'open', type: 'boolean', default: null, description: 'Abierto (controlado). Con onOpenChange; sin él, el diálogo guarda su estado (defaultOpen).' },
    { name: 'labels', type: '{ close?: string; float?: string; dock?: string }', default: null, description: 'Textos accesibles del botón de cerrar y del asa flotante; cambian en vivo sin reconstruir el diálogo.' },
    { name: 'sharedSplit', type: '"none" | "words" | "chars" | "auto" | "fade"', default: 'none', description: 'Cómo viajan al diálogo las piezas data-mk-shared que no dicen otra cosa: bloque, palabra a palabra, letra a letra, automático o fundido (Dialog.Root; atributo shared-split en mk-dialog; variable --mk-dialog-shared-split). Pruébalo en las fichas de contacto.' },
    { name: 'sharedStagger', type: 'number', default: null, description: 'Segundos entre piezas al dividir: 0.02 por palabra y 0.008 por letra si se omite (Dialog.Root; --mk-dialog-shared-stagger con unidad, 20ms).' },
    { name: 'onOpenChange', type: '(open: boolean) => void', default: null, description: 'Al abrirse o cerrarse.' },
  ],
};

export default spec;
