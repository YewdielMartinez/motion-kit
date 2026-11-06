import type { CustomizeSpec } from '../../lib/customize';

/*
 * The panel drives «Responder a todos» (a bloom button). A colour's default here is only the swatch the
 * panel starts on: untouched colours keep the theme tokens, in every theme.
 */
const spec: CustomizeSpec = {
  props: [
    { name: 'mode', type: '"fuse" | "split" | "bloom"', default: 'fuse', description: 'fuse: dos botones que se funden al confirmar. split: un botón que se divide en dos opciones. bloom: un botón del que nace el contenido como un líquido.' },
    { name: 'items', type: 'FuseBloomItem[]', default: null, description: 'bloom: lo que sale del botón. Cada uno: id, label, sublabel, image, initials, icon, tone ("default" | "warn"), removable, count y color.' },
    { name: 'layout', type: '"list" | "grid" | "stack"', default: 'list', description: 'bloom: píldoras en lista o en rejilla, o fotos abiertas en abanico con un leve giro (stack).', control: { kind: 'select', options: ['list', 'grid', 'stack'] }, attr: 'layout' },
    { name: 'trigger', type: '"click" | "hold"', default: 'click', description: 'bloom: click abre y la segunda pulsación confirma. hold enseña mientras se mantiene: soltar en el botón confirma, salir y soltar cancela.', control: { kind: 'select', options: ['click', 'hold'] }, attr: 'trigger' },
    { name: 'side', type: '"auto" | "top" | "bottom"', default: 'auto', description: 'bloom: lado preferido del panel; se gira si el otro tiene sitio y nunca sale de sus contenedores.', control: { kind: 'select', options: ['auto', 'top', 'bottom'] }, attr: 'side' },
    { name: 'columns', type: 'number', default: 2, description: 'bloom: columnas de píldoras (sin fijarlo, una lista que no cabe toma más).', control: { kind: 'range', min: 1, max: 3, step: 1 }, attr: 'columns' },
    { name: 'secondary', type: '{ id, label, icon? }[]', default: null, description: 'bloom: botones al lado del principal (con icono, se quedan en el icono si la fila no cabe).' },
    { name: 'selectable', type: 'boolean', default: false, description: 'bloom: elegir un elemento llama a onSelect (y cierra, salvo closeOnSelect false).', control: { kind: 'toggle' }, attr: 'selectable' },
    { name: 'closeButton', type: 'boolean', default: true, description: 'bloom: un botón redondo de cerrar brota de la fila mientras está abierto.' },
    { name: 'closeOnSelect', type: 'boolean', default: true, description: 'bloom: elegir un elemento cierra el panel.' },
    { name: 'icon', type: 'string', default: null, description: 'bloom: icono del botón principal (nombre de Material Symbols o un <svg>).' },
    { name: 'labels', type: '{ primary?, sublabel?, header?, secondary?, confirm?, loading?, success?, error?, empty?, prompt?, … }', default: null, description: 'Textos. En bloom, {count} y {percent} se sustituyen (la cifra rueda) y "uno|varios" o "ninguno|uno|varios" eligen la forma.' },
    { name: 'onConfirm', type: '(detail: { waitUntil, progress }) => unknown | Promise<unknown>', default: null, description: 'Se ejecuta al confirmar; una promesa mantiene la carga, si se rechaza (o devuelve false) muestra el error. progress(0…1) llena la píldora en bloom.' },
    { name: 'onCancel', type: '() => void', default: null, description: 'Al pulsar Cancelar (fuse) o al cerrar sin confirmar (split, bloom: Esc, clic fuera, cerrar).' },
    { name: 'onSelect', type: '(item) => void', default: null, description: 'bloom con selectable: el elemento elegido.' },
    { name: 'onRemove', type: '(item, items) => void', default: null, description: 'bloom: un elemento quitado y los que quedan.' },
    { name: 'onSecondary', type: '(id: string) => void', default: null, description: 'bloom: un botón secundario pulsado.' },
    { name: 'onStateChange', type: '(state: "idle" | "open" | "loading" | "success" | "error") => void', default: null, description: 'Cada cambio de estado.' },
    { name: 'resetAfter', type: 'number', default: 1800, description: 'ms en éxito antes de volver al principio (0 = se queda hasta reset()).', control: { kind: 'range', min: 0, max: 5000, step: 100 }, attr: 'reset-after' },
    { name: 'duration', type: 'number', default: 650, description: 'Duración de cada fusión, división o apertura, en ms.', control: { kind: 'range', min: 300, max: 1500, step: 50 }, attr: 'duration' },
    { name: 'gooStrength', type: 'number', default: 10, description: 'Desenfoque del filtro gooey en px: más alto, más líquido (0 = sin goo). 7 por defecto en fuse y split.', control: { kind: 'range', min: 0, max: 16, step: 1 }, attr: 'goo-strength' },
    { name: 'gap', type: 'number', default: 8, description: 'Separación entre las píldoras de la fila.', control: { kind: 'range', min: 0, max: 24, step: 1, unit: 'px' }, css: '--mk-fuse-gap' },
    { name: 'height', type: 'number', default: 48, description: 'Altura de las píldoras de la fila (44 en fuse y split).', control: { kind: 'range', min: 36, max: 60, step: 1, unit: 'px' }, css: '--mk-fuse-height' },
    { name: 'tone', type: '"neutral" | "danger"', default: 'neutral', description: 'danger pinta la confirmación con el color de error (por defecto en split).', control: { kind: 'select', options: ['neutral', 'danger'] }, attr: 'tone' },
    { name: 'align', type: '"start" | "center" | "end"', default: 'end', description: 'Hacia dónde se coloca la fila dentro de su huella (center en fuse).', control: { kind: 'select', options: ['start', 'center', 'end'] }, attr: 'align' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva los botones.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'panelColor', type: 'string', default: '#1f1f1f', description: 'bloom: fondo del panel (por defecto --mk-surface-3).', control: { kind: 'color' }, css: '--mk-fuse-panel' },
    { name: 'itemColor', type: 'string', default: '#0e0e0e', description: 'bloom: fondo de las píldoras (por defecto --mk-surface-1).', control: { kind: 'color' }, css: '--mk-fuse-item' },
    { name: 'warnColor', type: 'string', default: '#ffb4ab', description: 'bloom: color de los avisos (por defecto --mk-error).', control: { kind: 'color' }, css: '--mk-fuse-warn' },
    { name: 'surfaceColor', type: 'string', default: '#2a2a2a', description: 'Fondo de los botones secundarios y de cerrar (por defecto --mk-surface-4).', control: { kind: 'color' }, css: '--mk-fuse-surface' },
    { name: 'textColor', type: 'string', default: '#ffffff', description: 'Texto sobre esa superficie (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-fuse-text' },
    { name: 'primaryColor', type: 'string', default: '#ffffff', description: 'Fondo del botón principal y de la píldora fundida (por defecto --mk-text; --mk-error en danger).', control: { kind: 'color' }, css: '--mk-fuse-primary' },
    { name: 'primaryTextColor', type: 'string', default: '#000000', description: 'Texto del botón principal (por defecto --mk-bg).', control: { kind: 'color' }, css: '--mk-fuse-on-primary' },
    { name: 'successColor', type: 'string', default: '#1f9d5b', description: 'Color del estado de éxito.', control: { kind: 'color' }, css: '--mk-fuse-success' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para el contenedor.' },
  ],
};

export default spec;
