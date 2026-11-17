import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'value', type: 'string[]', default: null, description: 'Etiquetas (controlado). Sin él, el campo guarda las suyas desde defaultValue.' },
    { name: 'defaultValue', type: 'string[]', default: null, description: 'Etiquetas iniciales cuando no es controlado.' },
    { name: 'suggestions', type: 'string[]', default: null, description: 'Se ofrecen al escribir (búsqueda difusa, sin tildes).' },
    { name: 'placeholder', type: 'string', default: 'Añadir etiqueta…', description: 'Texto del campo vacío.' },
    { name: 'label', type: 'string', default: 'Etiquetas', description: 'Nombre accesible (por defecto el <label> escrito).' },
    { name: 'name', type: 'string', default: null, description: 'Campos ocultos name[] para formularios.' },
    { name: 'max', type: 'number', default: 6, description: 'Máximo de etiquetas; al superarlo el campo vibra y lo explica.', control: { kind: 'range', min: 1, max: 10, step: 1 }, attr: 'max' },
    { name: 'restrict', type: 'boolean', default: false, description: 'Solo acepta etiquetas de las sugerencias.', control: { kind: 'toggle' }, attr: 'restrict' },
    { name: 'allowDuplicates', type: 'boolean', default: false, description: 'Permite repetidas (sin distinguir mayúsculas ni tildes).', control: { kind: 'toggle' }, attr: 'allow-duplicates' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva el campo.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'size', type: '"sm" | "md" | "lg"', default: 'md', description: 'Alto y letra del campo: 36, 44 o 52 px.', control: { kind: 'select', options: ['sm', 'md', 'lg'] }, attr: 'size' },
    { name: 'variant', type: '"filled" | "outlined"', default: 'filled', description: 'Relleno tonal o solo un filo, sin relleno.', control: { kind: 'select', options: ['filled', 'outlined'] }, attr: 'variant' },
    { name: 'labels', type: 'TagInputLabels', default: null, description: 'Textos fijos para otro idioma: remove, placeholder, name, suggestions, noSuggestions, duplicate, limit, notAllowed, added y removed.' },
    { name: 'validate', type: '(tag: string, tags: string[]) => string | null | void', default: null, description: 'Devuelve un mensaje para rechazar una etiqueta.' },
    { name: 'transform', type: '(tag: string) => string', default: null, description: 'Limpia la etiqueta antes de añadirla (por defecto quita espacios sobrantes).' },
    { name: 'radius', type: 'number', default: 12, description: 'Radio de las esquinas del campo.', control: { kind: 'range', min: 0, max: 32, step: 2, unit: 'px' }, css: '--mk-tag-input-radius' },
    { name: 'minHeight', type: 'number', default: 44, description: 'Alto mínimo del campo (pisa el de size).', control: { kind: 'range', min: 32, max: 72, step: 2, unit: 'px' }, css: '--mk-tag-input-min-height' },
    { name: 'gap', type: 'number', default: 5.6, description: 'Espacio entre chips y entrada.', control: { kind: 'range', min: 0, max: 16, step: 0.4, unit: 'px' }, css: '--mk-tag-input-gap' },
    { name: 'chipRadius', type: 'number', default: 8, description: 'Radio de cada chip.', control: { kind: 'range', min: 0, max: 16, step: 1, unit: 'px' }, css: '--mk-chip-radius' },
    { name: 'fill', type: 'string', default: '#121212', description: 'Relleno del campo (por defecto --mk-surface-3).', control: { kind: 'color' }, css: '--mk-tag-input-bg' },
    { name: 'borderColor', type: 'string', default: '#6e6e6e', description: 'Filo de la variante outlined (por defecto --mk-outline).', control: { kind: 'color' }, css: '--mk-tag-input-border' },
    { name: 'chipColor', type: 'string', default: '#ffffff', description: 'Fondo de los chips (por defecto --mk-accent-soft).', control: { kind: 'color' }, css: '--mk-chip-bg' },
    { name: 'chipTextColor', type: 'string', default: '#000000', description: 'Texto de los chips (por defecto --mk-on-accent-soft).', control: { kind: 'color' }, css: '--mk-chip-color' },
    { name: 'errorColor', type: 'string', default: '#ffb4ab', description: 'Mensaje y anillo de una etiqueta rechazada (por defecto --mk-error).', control: { kind: 'color' }, css: '--mk-tag-input-error' },
    { name: 'onChange', type: '(tags: string[]) => void', default: null, description: 'Cada cambio de las etiquetas.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
