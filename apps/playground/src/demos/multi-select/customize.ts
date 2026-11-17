import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'options', type: 'MultiSelectOption[]', default: null, description: 'Opciones { value, label, group?, hint?, disabled? }. Sin ellas se leen del <select multiple> interior.' },
    { name: 'value', type: 'string[]', default: null, description: 'Valores elegidos (controlado). Sin él, el campo guarda los suyos desde defaultValue.' },
    { name: 'defaultValue', type: 'string[]', default: null, description: 'Valores iniciales cuando no es controlado.' },
    { name: 'placeholder', type: 'string', default: 'Buscar…', description: 'Texto de la búsqueda vacía.' },
    { name: 'label', type: 'string', default: 'Selección', description: 'Nombre accesible (por defecto el <label> escrito).' },
    { name: 'name', type: 'string', default: null, description: 'Campos ocultos name[] para formularios (sin <select> escrito).' },
    { name: 'max', type: 'number', default: 3, description: 'Máximo de opciones elegibles; al llegar el campo vibra y el resto se apaga.', control: { kind: 'range', min: 1, max: 8, step: 1 }, attr: 'max' },
    { name: 'closeOnSelect', type: 'boolean', default: false, description: 'Cierra la lista tras cada elección.', control: { kind: 'toggle' }, attr: 'close-on-select' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva el campo.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'size', type: '"sm" | "md" | "lg"', default: 'md', description: 'Alto y letra del campo: 36, 44 o 52 px.', control: { kind: 'select', options: ['sm', 'md', 'lg'] }, attr: 'size' },
    { name: 'variant', type: '"filled" | "outlined"', default: 'filled', description: 'Relleno tonal o solo un filo, sin relleno.', control: { kind: 'select', options: ['filled', 'outlined'] }, attr: 'variant' },
    { name: 'labels', type: 'MultiSelectLabels', default: null, description: 'Textos fijos para otro idioma: clearAll, remove, cleared, noResults, limit, added, removed, search y name.' },
    { name: 'radius', type: 'number', default: 12, description: 'Radio de las esquinas del campo.', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-multi-select-radius' },
    { name: 'minHeight', type: 'number', default: 44, description: 'Alto mínimo del campo (pisa el de size).', control: { kind: 'range', min: 32, max: 72, step: 2, unit: 'px' }, css: '--mk-multi-select-min-height' },
    { name: 'gap', type: 'number', default: 5.6, description: 'Espacio entre chips y búsqueda.', control: { kind: 'range', min: 0, max: 16, step: 0.4, unit: 'px' }, css: '--mk-multi-select-gap' },
    { name: 'chipRadius', type: 'number', default: 8, description: 'Radio de cada chip.', control: { kind: 'range', min: 0, max: 16, step: 1, unit: 'px' }, css: '--mk-chip-radius' },
    { name: 'listRadius', type: 'number', default: 16, description: 'Radio de la lista de opciones.', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-listbox-radius' },
    { name: 'optionHeight', type: 'number', default: 40, description: 'Alto mínimo de cada opción de la lista.', control: { kind: 'range', min: 28, max: 56, step: 2, unit: 'px' }, css: '--mk-listbox-option-height' },
    { name: 'fill', type: 'string', default: '#121212', description: 'Relleno del campo (por defecto --mk-surface-3).', control: { kind: 'color' }, css: '--mk-multi-select-bg' },
    { name: 'borderColor', type: 'string', default: '#6e6e6e', description: 'Filo de la variante outlined (por defecto --mk-outline).', control: { kind: 'color' }, css: '--mk-multi-select-border' },
    { name: 'chipColor', type: 'string', default: '#ffffff', description: 'Fondo de los chips (por defecto --mk-accent-soft).', control: { kind: 'color' }, css: '--mk-chip-bg' },
    { name: 'chipTextColor', type: 'string', default: '#000000', description: 'Texto de los chips (por defecto --mk-on-accent-soft).', control: { kind: 'color' }, css: '--mk-chip-color' },
    { name: 'listColor', type: 'string', default: '#050505', description: 'Fondo de la lista de opciones (por defecto --mk-surface-1).', control: { kind: 'color' }, css: '--mk-listbox-bg' },
    { name: 'pillColor', type: 'string', default: '#ffffff', description: 'Píldora de la opción activa (por defecto --mk-accent-soft).', control: { kind: 'color' }, css: '--mk-listbox-pill' },
    { name: 'onChange', type: '(values: string[]) => void', default: null, description: 'Cada cambio de la selección.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
