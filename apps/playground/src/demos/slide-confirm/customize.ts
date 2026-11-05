import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'label', type: 'string', default: 'Desliza para pagar', description: 'Texto de la pista (y nombre accesible del pulgar).', control: { kind: 'text' }, attr: 'label' },
    { name: 'loadingLabel', type: 'string', default: 'Procesando…', description: 'Texto mientras la promesa de onConfirm está pendiente.', control: { kind: 'text' }, attr: 'loading-label' },
    { name: 'successLabel', type: 'string', default: 'Pagado', description: 'Texto al confirmarse.', control: { kind: 'text' }, attr: 'success-label' },
    { name: 'errorLabel', type: 'string', default: 'Pago rechazado', description: 'Texto si la promesa se rechaza (antes de volver al inicio).', control: { kind: 'text' }, attr: 'error-label' },
    { name: 'threshold', type: 'number', default: 0.9, description: 'Progreso (0–1) a partir del cual soltar confirma; antes, el pulgar vuelve con resorte.', control: { kind: 'range', min: 0.5, max: 1, step: 0.05 }, attr: 'threshold' },
    { name: 'resetAfter', type: 'number', default: 0, description: 'Milisegundos tras el éxito para volver al inicio (0 lo deja confirmado; la demo usa 3200).', control: { kind: 'range', min: 0, max: 8000, step: 200, unit: 'ms' }, attr: 'reset-after' },
    { name: 'errorDuration', type: 'number', default: 1800, description: 'Milisegundos que se muestra el error antes de volver al inicio.', control: { kind: 'range', min: 600, max: 5000, step: 100, unit: 'ms' }, attr: 'error-duration' },
    { name: 'burst', type: 'boolean', default: true, description: 'Partículas desde el pulgar al confirmarse.', control: { kind: 'toggle' }, attr: 'burst' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Atenúa el control e ignora arrastre y teclado.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'height', type: 'number | string', default: 60, description: 'Alto de la pista; el pulgar se ajusta (--mk-slide-height).', control: { kind: 'range', min: 44, max: 84, step: 2, unit: 'px' }, css: '--mk-slide-height' },
    { name: 'trackColor', type: 'string', default: '#1a1a1a', description: 'Color de la pista; sin valor usa --mk-surface-4 (--mk-slide-track).', control: { kind: 'color' }, css: '--mk-slide-track' },
    { name: 'fillColor', type: 'string', default: '#3d3d3d', description: 'Estela tras el pulgar; sin valor, el texto al 14 % sobre la pista (--mk-slide-fill).', control: { kind: 'color' }, css: '--mk-slide-fill' },
    { name: 'thumbColor', type: 'string', default: '#ffffff', description: 'Color del pulgar; sin valor usa --mk-text (--mk-slide-thumb).', control: { kind: 'color' }, css: '--mk-slide-thumb' },
    { name: 'iconColor', type: 'string', default: '#000000', description: 'Color de la flecha y el spinner; sin valor usa --mk-bg (--mk-slide-icon).', control: { kind: 'color' }, css: '--mk-slide-icon' },
    { name: 'successColor', type: 'string', default: '#ffffff', description: 'Barrido de éxito; sin valor usa --mk-accent (--mk-slide-success).', control: { kind: 'color' }, css: '--mk-slide-success' },
    { name: 'errorColor', type: 'string', default: '#ffb4ab', description: 'Pulgar y tinte de error; sin valor usa --mk-error (--mk-slide-error).', control: { kind: 'color' }, css: '--mk-slide-error' },
    { name: 'onConfirm', type: '() => unknown | Promise<unknown>', default: null, description: 'Se llama al confirmar; una promesa mantiene el estado de carga (rechazada = error).' },
    { name: 'onStateChange', type: '(state: SlideConfirmState) => void', default: null, description: 'Cada cambio de estado: idle, dragging, loading, success o error.' },
    { name: 'name', type: 'string', default: null, description: 'Campo oculto del formulario: vale "confirmed" tras el éxito.' },
    { name: 'hint', type: 'string', default: 'Arrastra el control hasta el final, o pulsa Intro, para confirmar.', description: 'Descripción oculta del gesto para tecnologías de apoyo.' },
    { name: 'instanceRef', type: 'MutableRefObject<SlideConfirmInstance | null>', default: null, description: 'Instancia con reset(), confirm() y state.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra de la pista.' },
  ],
};

export default spec;
