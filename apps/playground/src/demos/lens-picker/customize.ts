import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'options', type: 'LensPickerOption[]', default: null, description: 'Opciones: value, label, meta (año, apertura…), index, image, alt y disabled.' },
    { name: 'value', type: 'string', default: null, description: 'Opción elegida (controlado).' },
    { name: 'defaultValue', type: 'string', default: null, description: 'Opción elegida al empezar, sin controlarla.' },
    { name: 'side', type: '"left" | "right"', default: 'left', description: 'Lado en el que queda el anillo; la vista previa ocupa el otro.', control: { kind: 'select', options: ['left', 'right'] }, attr: 'side' },
    { name: 'radius', type: 'number', default: 240, description: 'Radio del anillo en px. Sin él, se calcula a partir de la altura.', control: { kind: 'range', min: 140, max: 640, step: 10 }, attr: 'radius' },
    { name: 'spread', type: 'number', default: 17, description: 'Grados entre dos opciones.', control: { kind: 'range', min: 8, max: 28, step: 1, unit: '°' }, attr: 'spread' },
    { name: 'visible', type: 'number', default: 3, description: 'Opciones a la vista a cada lado de la elegida.', control: { kind: 'range', min: 1, max: 6, step: 1 }, attr: 'visible' },
    { name: 'blur', type: 'number', default: 5, description: 'Desenfoque en px en los extremos del arco (0 = sin desenfoque).', control: { kind: 'range', min: 0, max: 16, step: 1, unit: 'px' }, attr: 'blur' },
    { name: 'fade', type: 'number', default: 0.85, description: 'Cuánto cae la opacidad con la distancia, de 0 a 1.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'fade' },
    { name: 'ticks', type: 'boolean', default: true, description: 'Escala de marcas que gira con el anillo y marca fija de índice.', control: { kind: 'toggle' } },
    { name: 'loop', type: 'boolean', default: false, description: 'Une los extremos: tras la última opción vuelve la primera.', control: { kind: 'toggle' }, attr: 'loop' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva el anillo y el campo del formulario.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'height', type: 'number', default: 22, description: 'Altura del anillo.', control: { kind: 'range', min: 16, max: 32, step: 1, unit: 'rem' }, css: '--mk-lens-height' },
    { name: 'size', type: 'number', default: 2, description: 'Tamaño del nombre en foco (por defecto se adapta al ancho).', control: { kind: 'range', min: 1.25, max: 3, step: 0.125, unit: 'rem' }, css: '--mk-lens-size' },
    { name: 'previewRadius', type: 'number', default: 24, description: 'Radio de las esquinas de la vista previa.', control: { kind: 'range', min: 12, max: 32, step: 4, unit: 'px' }, css: '--mk-lens-preview-radius' },
    { name: 'color', type: 'string', default: '#ffffff', description: 'Color de los nombres (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-lens-color' },
    { name: 'metaColor', type: 'string', default: '#a3a3a3', description: 'Color del índice y del texto pequeño (por defecto --mk-muted).', control: { kind: 'color' }, css: '--mk-lens-meta' },
    { name: 'tickColor', type: 'string', default: '#ffffff', description: 'Color de la escala de marcas (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-lens-tick' },
    { name: 'markColor', type: 'string', default: '#ffffff', description: 'Color de la marca de índice (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-lens-mark' },
    { name: 'lineColor', type: 'string', default: '#ffffff', description: 'Color de la línea de progreso (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-lens-line' },
    { name: 'name', type: 'string', default: null, description: 'Nombre del campo oculto para formularios.' },
    { name: 'label', type: 'string', default: 'Seleccionar', description: 'Nombre accesible de la lista.' },
    { name: 'onInput', type: '(value: string) => void', default: null, description: 'Cada vez que cambia la opción bajo la marca, también mientras arrastras.' },
    { name: 'onChange', type: '(value: string) => void', default: null, description: 'Cuando la elección queda decidida: al soltar, hacer clic o pulsar una tecla.' },
    { name: 'instanceRef', type: 'MutableRefObject<LensPickerInstance | null>', default: null, description: 'La instancia: setValue(value, notify), setOptions(options), update(options), value e index.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
