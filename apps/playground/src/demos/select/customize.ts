import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'options', type: 'SelectOption[]', default: null, description: 'Opciones { value, label, disabled?, group? }; group crea encabezados. Sin ellas se leen del <select> interior.' },
    { name: 'value', type: 'string', default: null, description: 'Valor elegido (controlado). Sin él, el select guarda el suyo desde defaultValue.' },
    { name: 'defaultValue', type: 'string', default: null, description: 'Valor inicial cuando no es controlado.' },
    { name: 'name', type: 'string', default: null, description: 'Nombre del <select> que se crea para los formularios (uno escrito conserva el suyo).' },
    { name: 'label', type: 'string', default: null, description: 'Nombre accesible; el botón se lee «label: elegido».' },
    { name: 'placeholder', type: 'string', default: 'Elige…', description: 'Texto mientras no hay elección (por defecto el de la opción vacía).' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva el botón.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'size', type: '"sm" | "md" | "lg"', default: 'md', description: 'Alto y tamaño de letra del botón: 32, 40 o 48 px.', control: { kind: 'select', options: ['sm', 'md', 'lg'] }, attr: 'size' },
    { name: 'variant', type: '"filled" | "outlined"', default: 'filled', description: 'Relleno tonal o solo un filo, sin relleno.', control: { kind: 'select', options: ['filled', 'outlined'] }, attr: 'variant' },
    { name: 'labels', type: 'SelectLabels', default: null, description: 'Textos fijos para otro idioma: menu (nombre del menú), placeholder y trigger («{label}: {value}»).' },
    { name: 'height', type: 'number', default: 40, description: 'Alto del botón (pisa el de size).', control: { kind: 'range', min: 28, max: 64, step: 2, unit: 'px' }, css: '--mk-select-height' },
    { name: 'radius', type: 'number', default: 12, description: 'Radio de las esquinas del botón.', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-select-radius' },
    { name: 'fontSize', type: 'number', default: 14, description: 'Tamaño de letra del botón.', control: { kind: 'range', min: 12, max: 20, step: 1, unit: 'px' }, css: '--mk-select-font-size' },
    { name: 'gap', type: 'number', default: 8, description: 'Espacio entre el texto y el chevron.', control: { kind: 'range', min: 0, max: 20, step: 1, unit: 'px' }, css: '--mk-select-gap' },
    { name: 'menuRadius', type: 'number', default: 16, description: 'Radio de las esquinas del menú.', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-select-menu-radius' },
    { name: 'itemHeight', type: 'number', default: 36, description: 'Alto mínimo de cada opción del menú.', control: { kind: 'range', min: 28, max: 56, step: 2, unit: 'px' }, css: '--mk-select-item-height' },
    { name: 'fill', type: 'string', default: '#121212', description: 'Relleno del botón (por defecto --mk-surface-3).', control: { kind: 'color' }, css: '--mk-select-bg' },
    { name: 'color', type: 'string', default: '#ffffff', description: 'Color del texto del botón (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-select-color' },
    { name: 'placeholderColor', type: 'string', default: '#a1a1a1', description: 'Color del texto mientras no hay elección (por defecto --mk-muted).', control: { kind: 'color' }, css: '--mk-select-placeholder' },
    { name: 'borderColor', type: 'string', default: '#6e6e6e', description: 'Filo de la variante outlined (por defecto --mk-outline).', control: { kind: 'color' }, css: '--mk-select-border' },
    { name: 'menuColor', type: 'string', default: '#050505', description: 'Fondo del menú (por defecto --mk-surface-1).', control: { kind: 'color' }, css: '--mk-select-menu-bg' },
    { name: 'itemHoverColor', type: 'string', default: '#0c0c0c', description: 'Fondo de la opción bajo el puntero o el foco (por defecto --mk-surface-2).', control: { kind: 'color' }, css: '--mk-select-item-hover' },
    { name: 'onChange', type: '(value: string) => void', default: null, description: 'Al elegir una opción.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
