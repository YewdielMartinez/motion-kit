import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'state', type: '"idle" | "dirty" | "saving" | "saved" | "error"', default: 'idle', description: 'Estado que muestra. En la demo lo lleva schedule() al escribir; también se puede fijar a mano (setState, atributo state o prop state).' },
    { name: 'size', type: '"sm" | "md" | "lg"', default: 'md', description: 'Tamaño del indicador: alto, texto e icono.', control: { kind: 'select', options: ['sm', 'md', 'lg'] }, attr: 'size' },
    { name: 'variant', type: '"pill" | "plain"', default: 'pill', description: 'Píldora con superficie tonal, o solo icono y texto sin fondo.', control: { kind: 'select', options: ['pill', 'plain'] }, attr: 'variant' },
    { name: 'showTime', type: 'boolean', default: true, description: 'Muestra el tiempo transcurrido tras «Guardado» («hace 5 s»), que avanza solo.', control: { kind: 'toggle' }, attr: 'show-time' },
    { name: 'delay', type: 'number', default: 800, description: 'Milisegundos que schedule() espera desde el último cambio antes de guardar.', control: { kind: 'range', min: 200, max: 2000, step: 100, unit: 'ms' }, attr: 'delay' },
    { name: 'minSaving', type: 'number', default: 400, description: 'Milisegundos mínimos que se ve «Guardando…», para que un guardado rápido no parpadee (0 lo desactiva).', control: { kind: 'range', min: 0, max: 1500, step: 50, unit: 'ms' }, attr: 'min-saving' },
    { name: 'labels', type: 'SaveStatusLabels', default: null, description: 'Textos: idle, dirty, saving, saved, error, retry y now (el tiempo recién guardado). En español por defecto.' },
    { name: 'savedAt', type: 'Date | string | number', default: null, description: 'Cuándo se guardó por última vez, para empezar en «Guardado» con su tiempo.' },
    { name: 'locale', type: 'string', default: 'es', description: 'Idioma del tiempo relativo («hace 5 s», «hace 3 min»).' },
    { name: 'height', type: 'number', default: 32, description: 'Alto de la píldora (por defecto 32 px; 26 en sm y 40 en lg).', control: { kind: 'range', min: 24, max: 56, step: 2, unit: 'px' }, css: '--mk-save-status-height' },
    { name: 'paddingX', type: 'number', default: 10, description: 'Relleno lateral de la píldora.', control: { kind: 'range', min: 0, max: 24, step: 1, unit: 'px' }, css: '--mk-save-status-padding-x' },
    { name: 'gap', type: 'number', default: 8, description: 'Espacio entre el icono, el texto, el tiempo y el botón.', control: { kind: 'range', min: 0, max: 16, step: 1, unit: 'px' }, css: '--mk-save-status-gap' },
    { name: 'radius', type: 'number', default: 24, description: 'Radio de la píldora y del botón de reintento (por defecto 999 px, píldora completa).', control: { kind: 'range', min: 0, max: 24, step: 1, unit: 'px' }, css: '--mk-save-status-radius' },
    { name: 'iconSize', type: 'number', default: 18, description: 'Tamaño del icono de la nube.', control: { kind: 'range', min: 12, max: 32, step: 1, unit: 'px' }, css: '--mk-save-status-icon-size' },
    { name: 'fontSize', type: 'number', default: 13, description: 'Tamaño del texto (por defecto 13 px; 12 en sm y 15 en lg).', control: { kind: 'range', min: 10, max: 18, step: 1, unit: 'px' }, css: '--mk-save-status-font-size' },
    { name: 'duration', type: 'number', default: 0.3, description: 'Duración de las transiciones de color y de glifo del icono.', control: { kind: 'range', min: 0, max: 1, step: 0.05, unit: 's' }, css: '--mk-save-status-duration' },
    { name: 'backgroundColor', type: 'string', default: '#121212', description: 'Fondo de la píldora (por defecto --mk-surface-3).', control: { kind: 'color' }, css: '--mk-save-status-bg' },
    { name: 'textColor', type: 'string', default: '#ffffff', description: 'Color del texto (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-save-status-color' },
    { name: 'savingColor', type: 'string', default: '#ffffff', description: 'Color del icono mientras guarda (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-save-status-saving-color' },
    { name: 'savedColor', type: 'string', default: '#1f9d5b', description: 'Color del icono guardado y de su anillo (el verde de loading-button).', control: { kind: 'color' }, css: '--mk-save-status-saved-color' },
    { name: 'errorColor', type: 'string', default: '#ffb4ab', description: 'Color del icono y del texto en error (por defecto --mk-error).', control: { kind: 'color' }, css: '--mk-save-status-error-color' },
    { name: 'retryColor', type: 'string', default: '#ffb4ab', description: 'Fondo del botón «Reintentar» (por defecto --mk-error).', control: { kind: 'color' }, css: '--mk-save-status-retry-bg' },
    { name: 'onRetry', type: '() => void', default: null, description: 'Se pulsó «Reintentar». Por defecto el componente vuelve a ejecutar el último guardado; mk:retry se puede cancelar.' },
    { name: 'onStateChange', type: '(state, previous) => void', default: null, description: 'Cada cambio de estado (evento mk:state-change en el elemento).' },
  ],
};

export default spec;
