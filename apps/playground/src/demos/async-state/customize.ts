import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'state', type: '"loading" | "error" | "empty" | "ready"', default: 'ready', description: 'Estado que muestra. En la demo lo llevan los botones Cargar / Error / Vacío con run(); también se fija a mano (setState, atributo state o prop state).' },
    { name: 'variant', type: '"plain" | "card"', default: 'plain', description: 'Sin superficie, o los estados sobre una tarjeta tonal con borde.', control: { kind: 'select', options: ['plain', 'card'] }, attr: 'variant' },
    { name: 'duration', type: 'number', default: 0.3, description: 'Segundos del fundido con blur entre paneles; la altura tarda un tercio más.', control: { kind: 'range', min: 0.1, max: 1.5, step: 0.05, unit: 's' }, attr: 'duration' },
    { name: 'blur', type: 'number', default: 8, description: 'Desenfoque del fundido, en px.', control: { kind: 'range', min: 0, max: 24, step: 1, unit: 'px' }, attr: 'blur' },
    { name: 'minLoading', type: 'number', default: 0, description: 'Milisegundos que run() mantiene el estado de carga como mínimo, para que una respuesta rápida no parpadee.', control: { kind: 'range', min: 0, max: 2000, step: 100, unit: 'ms' }, attr: 'min-loading' },
    { name: 'skeleton', type: '"text" | "avatar" | "image" | "card"', default: 'text', description: 'Forma del esqueleto integrado (la demo usa su propio panel de carga con filas de avatar).' },
    { name: 'lines', type: 'number', default: 3, description: 'Líneas del esqueleto de texto integrado.' },
    { name: 'animation', type: '"pulse" | "shimmer" | "none"', default: 'pulse', description: 'Animación del esqueleto integrado.' },
    { name: 'illustration', type: 'EmptyIllustration', default: 'inbox', description: 'Ilustración del vacío integrado (inbox, search, folder, error, success, none).' },
    { name: 'labels', type: 'AsyncStateLabels', default: null, description: 'Textos de los paneles integrados y de los anuncios: loading, errorTitle, errorDescription, retry, emptyTitle, emptyDescription y ready.' },
    { name: 'loading', type: 'ReactNode', default: null, description: 'Panel de carga propio (React). En el elemento: un hijo con slot="loading".' },
    { name: 'error', type: 'ReactNode', default: null, description: 'Panel de error propio. Un [data-mk-retry] dentro vuelve a ejecutar el último run().' },
    { name: 'empty', type: 'ReactNode', default: null, description: 'Panel de vacío propio.' },
    { name: 'minHeight', type: 'number', default: 0, description: 'Alto mínimo del envoltorio, para que no colapse mientras carga.', control: { kind: 'range', min: 0, max: 320, step: 10, unit: 'px' }, css: '--mk-async-state-min-height' },
    { name: 'padding', type: 'number', default: 0, description: 'Relleno del envoltorio (1.25rem en la variante card).', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-async-state-padding' },
    { name: 'radius', type: 'number', default: 0, description: 'Radio del envoltorio (24 px en la variante card).', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-async-state-radius' },
    { name: 'backgroundColor', type: 'string', default: '#050505', description: 'Fondo del envoltorio (transparente en plain; --mk-surface-1 en card).', control: { kind: 'color' }, css: '--mk-async-state-bg' },
    { name: 'borderColor', type: 'string', default: '#242424', description: 'Borde interior de 1 px (transparente en plain; --mk-outline-soft en card).', control: { kind: 'color' }, css: '--mk-async-state-border' },
    { name: 'onRetry', type: '() => void', default: null, description: 'Se pulsó «Reintentar» (antes del evento mk:retry, que se puede cancelar).' },
    { name: 'onAction', type: '(id, event) => void', default: null, description: 'Se pulsó una acción del vacío integrado.' },
    { name: 'onStateChange', type: '(state, previous) => void', default: null, description: 'Cada cambio de estado (evento mk:state-change en el elemento).' },
  ],
};

export default spec;
