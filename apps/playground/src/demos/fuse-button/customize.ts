import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'mode', type: '"fuse" | "split"', default: 'fuse', description: 'fuse: dos botones que se funden al confirmar. split: un botón que se divide en dos opciones.', control: { kind: 'select', options: ['fuse', 'split'] }, attr: 'mode' },
    { name: 'labels', type: '{ primary?, secondary?, confirm?, loading?, success?, error?, prompt? }', default: null, description: 'Textos: botón principal, cancelar, confirmación (split), en curso, éxito, error y aviso al abrir.' },
    { name: 'onConfirm', type: '() => unknown | Promise<unknown>', default: null, description: 'Se ejecuta al confirmar; una promesa mantiene el spinner y si se rechaza (o devuelve false) muestra el error.' },
    { name: 'onCancel', type: '() => void', default: null, description: 'Se llama al pulsar Cancelar (o Esc / clic fuera en split).' },
    { name: 'onStateChange', type: '(state: "idle" | "open" | "loading" | "success" | "error") => void', default: null, description: 'Cada cambio de estado.' },
    { name: 'resetAfter', type: 'number', default: 1800, description: 'ms en éxito antes de separarse otra vez (0 = se queda hasta reset()).', control: { kind: 'range', min: 0, max: 5000, step: 100 }, attr: 'reset-after' },
    { name: 'duration', type: 'number', default: 650, description: 'Duración de cada fusión o división, en ms.', control: { kind: 'range', min: 300, max: 1500, step: 50 }, attr: 'duration' },
    { name: 'gooStrength', type: 'number', default: 7, description: 'Desenfoque del filtro gooey en px: más alto, más líquido (0 = sin goo).', control: { kind: 'range', min: 0, max: 14, step: 1 }, attr: 'goo-strength' },
    { name: 'gap', type: 'number', default: 8, description: 'Separación entre las dos píldoras.', control: { kind: 'range', min: 0, max: 24, step: 1, unit: 'px' }, css: '--mk-fuse-gap' },
    { name: 'height', type: 'number', default: 44, description: 'Altura de las píldoras.', control: { kind: 'range', min: 32, max: 60, step: 1, unit: 'px' }, css: '--mk-fuse-height' },
    { name: 'tone', type: '"neutral" | "danger"', default: 'neutral', description: 'danger pinta la confirmación con el color de error (por defecto en split).', control: { kind: 'select', options: ['neutral', 'danger'] }, attr: 'tone' },
    { name: 'align', type: '"start" | "center" | "end"', default: 'center', description: 'Dónde se colocan los estados más estrechos dentro de su huella (end por defecto en split).', control: { kind: 'select', options: ['start', 'center', 'end'] }, attr: 'align' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva los botones.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'surfaceColor', type: 'string', default: '#1a1a1a', description: 'Fondo de Cancelar y del botón que abre (por defecto --mk-surface-4).', control: { kind: 'color' }, css: '--mk-fuse-surface' },
    { name: 'textColor', type: 'string', default: '#ffffff', description: 'Texto sobre esa superficie (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-fuse-text' },
    { name: 'primaryColor', type: 'string', default: '#ffffff', description: 'Fondo del botón principal y de la píldora fundida (por defecto --mk-text; --mk-error en danger).', control: { kind: 'color' }, css: '--mk-fuse-primary' },
    { name: 'primaryTextColor', type: 'string', default: '#000000', description: 'Texto del botón principal (por defecto --mk-bg).', control: { kind: 'color' }, css: '--mk-fuse-on-primary' },
    { name: 'successColor', type: 'string', default: '#1f9d5b', description: 'Color del estado de éxito.', control: { kind: 'color' }, css: '--mk-fuse-success' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para el contenedor.' },
  ],
};

export default spec;
