import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'items', type: '{ label: string; href?: string }[]', default: null, description: 'Opciones de la barra; con href se dibujan como enlaces.' },
    { name: 'initialActive', type: 'number', default: 0, description: 'Índice elegido al empezar (sin control: con active lo controlas tú).' },
    { name: 'active', type: 'number', default: null, description: 'Índice controlado: el blob salta cuando cambia.' },
    { name: 'onChange', type: '(index: number, item: BlobNavItem) => void', default: null, description: 'Se llama cuando la persona elige otra opción.' },
    { name: 'mode', type: '"nav" | "tabs"', default: 'nav', description: 'Navegación con aria-current o pestañas con aria-selected y foco itinerante.', control: { kind: 'select', options: ['nav', 'tabs'] }, attr: 'mode' },
    { name: 'animationTime', type: 'number', default: 600, description: 'Duración del salto del blob, en ms.', control: { kind: 'range', min: 250, max: 1400, step: 50 }, attr: 'animation-time' },
    { name: 'particleCount', type: 'number', default: 15, description: 'Gotas que salpican alrededor del blob al aterrizar (0 = ninguna).', control: { kind: 'range', min: 0, max: 30, step: 1 }, attr: 'particle-count' },
    { name: 'particleDistances', type: '[number, number]', default: '90, 10', description: 'Hasta dónde salen las gotas y a qué distancia del centro vuelven, en px.', control: { kind: 'text' }, attr: 'particle-distances' },
    { name: 'particleR', type: 'number', default: 100, description: 'Giro de las gotas al volver al blob, en grados.', control: { kind: 'range', min: 0, max: 360, step: 10 }, attr: 'particle-r' },
    { name: 'timeVariance', type: 'number', default: 300, description: 'Tiempo extra aleatorio de cada gota, en ms.', control: { kind: 'range', min: 0, max: 1000, step: 50 }, attr: 'time-variance' },
    { name: 'gooStrength', type: 'number', default: 6, description: 'Desenfoque del filtro gooey en px: más alto, más líquido (0 = sin goo).', control: { kind: 'range', min: 0, max: 12, step: 1 }, attr: 'goo-strength' },
    { name: 'height', type: 'number', default: 40, description: 'Altura de cada opción.', control: { kind: 'range', min: 28, max: 56, step: 1, unit: 'px' }, css: '--mk-blob-nav-height' },
    { name: 'blobColor', type: 'string', default: '#ffffff', description: 'Color del blob (por defecto el inverso del fondo: --mk-text).', control: { kind: 'color' }, css: '--mk-blob-nav-blob' },
    { name: 'activeTextColor', type: 'string', default: '#000000', description: 'Texto de la opción elegida, sobre el blob (por defecto --mk-bg).', control: { kind: 'color' }, css: '--mk-blob-nav-active-text' },
    { name: 'textColor', type: 'string', default: '#a1a1a1', description: 'Texto de las demás opciones (por defecto --mk-muted).', control: { kind: 'color' }, css: '--mk-blob-nav-text' },
    { name: 'barColor', type: 'string', default: '#121212', description: 'Fondo de la barra (por defecto --mk-surface-3).', control: { kind: 'color' }, css: '--mk-blob-nav-bar' },
    { name: 'colors', type: 'string[]', default: '#ffffff', description: 'Tintes de las gotas, por turnos (por defecto el color del blob con un toque de acento).', control: { kind: 'color' }, css: '--mk-blob-nav-particle' },
    { name: 'label', type: 'string', default: 'Principal', description: 'Nombre accesible de la barra (Secciones en modo tabs).' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la barra.' },
  ],
};

export default spec;
