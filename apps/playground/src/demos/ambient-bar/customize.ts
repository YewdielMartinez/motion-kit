import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'items', type: 'AmbientBarItem[]', default: null, description: 'Pestañas: value, label, icon (Material Symbols o SVG), href, badge, avatar y disabled. Sin él, usa los enlaces y botones del marcado.' },
    { name: 'value', type: 'string', default: null, description: 'Pestaña elegida (controlada).' },
    { name: 'defaultValue', type: 'string', default: null, description: 'Pestaña elegida al empezar; por defecto, la marcada como actual o la primera.' },
    { name: 'mode', type: '"nav" | "tabs"', default: 'tabs', description: 'nav: enlaces con aria-current. tabs: tablist con aria-selected, la selección sigue a las flechas.', control: { kind: 'select', options: ['nav', 'tabs'] }, attr: 'mode' },
    { name: 'position', type: '"absolute" | "fixed" | "static"', default: 'absolute', description: 'absolute dentro del escenario, fixed sobre la ventana o static en el flujo.', control: { kind: 'select', options: ['absolute', 'fixed', 'static'] }, attr: 'position' },
    { name: 'intensity', type: 'number', default: 1, description: 'Fuerza del filo y del resplandor; 0 apaga el reflejo.', control: { kind: 'range', min: 0, max: 2, step: 0.1 }, css: '--mk-ambient-bar-intensity' },
    { name: 'rim', type: 'number', default: 1.5, description: 'Grosor del filo que refleja el contenido.', control: { kind: 'range', min: 0, max: 6, step: 0.5, unit: 'px' }, css: '--mk-ambient-bar-rim' },
    { name: 'blur', type: 'number', default: 20, description: 'Desenfoque del cuerpo translúcido.', control: { kind: 'range', min: 0, max: 40, step: 2, unit: 'px' }, css: '--mk-ambient-bar-blur' },
    { name: 'hideOnScroll', type: 'boolean', default: false, description: 'Se va al bajar y vuelve al subir.', control: { kind: 'toggle' }, attr: 'hide-on-scroll' },
    { name: 'sampleRate', type: 'number', default: 4, description: 'Lecturas por segundo de un vídeo o lienzo; 0 solo al cargar. Solo mientras la barra está en pantalla.', control: { kind: 'range', min: 0, max: 12, step: 1 }, attr: 'sample-rate' },
    { name: 'barColor', type: 'string', default: '#1f1f1f', description: 'Tinte del cuerpo (por defecto --mk-surface-3 al 80 %).', control: { kind: 'color' }, css: '--mk-ambient-bar-tint' },
    { name: 'pillColor', type: 'string', default: '#333333', description: 'Píldora de selección (por defecto --mk-text al 9 %).', control: { kind: 'color' }, css: '--mk-ambient-bar-pill' },
    { name: 'textColor', type: 'string', default: '#a3a3a3', description: 'Iconos y etiquetas (por defecto --mk-muted).', control: { kind: 'color' }, css: '--mk-ambient-bar-text' },
    { name: 'activeTextColor', type: 'string', default: '#ffffff', description: 'Icono y etiqueta de la pestaña elegida (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-ambient-bar-active-text' },
    { name: 'badgeColor', type: 'string', default: '#ffffff', description: 'Fondo de la insignia (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-ambient-bar-badge' },
    { name: 'badgeTextColor', type: 'string', default: '#000000', description: 'Cifra de la insignia (por defecto --mk-on-accent).', control: { kind: 'color' }, css: '--mk-ambient-bar-badge-text' },
    { name: 'source', type: 'HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | string | RefObject', default: null, description: 'Imagen, vídeo o lienzo (o un selector) del que tomar la luz. Una fuente con CORS cae en silencio al filo y al cuerpo.' },
    { name: 'scroller', type: 'HTMLElement | Window | string | RefObject', default: null, description: 'Qué observa hideOnScroll; también vale un antepasado del scroller real. Por defecto, la ventana.' },
    { name: 'label', type: 'string', default: 'Principal', description: 'Nombre accesible.' },
    { name: 'entrance', type: 'boolean', default: true, description: 'Sube y sale del desenfoque al crearse.' },
    { name: 'onChange', type: '(value: string, item: AmbientBarItem) => void', default: null, description: 'Al elegir otra pestaña; también emite mk:change.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
