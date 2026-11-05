import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'max', type: 'number', default: 5, description: 'Número de estrellas.', control: { kind: 'range', min: 3, max: 10, step: 1 }, attr: 'max' },
    { name: 'value', type: 'number', default: null, description: 'Valor controlado (con fracciones en modo lectura).' },
    { name: 'defaultValue', type: 'number', default: 0, description: 'Valor inicial sin control.' },
    { name: 'onChange', type: '(value: number) => void', default: null, description: 'Se llama al elegir o quitar una valoración.' },
    { name: 'allowClear', type: 'boolean', default: true, description: 'Pulsar la estrella elegida quita la valoración.', control: { kind: 'toggle' }, attr: 'allow-clear' },
    { name: 'readonly', type: 'boolean', default: false, description: 'Dibuja un valor fijo como imagen, sin interacción.', control: { kind: 'toggle' }, attr: 'readonly' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Atenúa el control e ignora la entrada.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'size', type: 'string', default: 32, description: 'Tamaño de cada estrella (--mk-star-size).', control: { kind: 'range', min: 16, max: 56, step: 1, unit: 'px' }, css: '--mk-star-size' },
    { name: 'color', type: 'string', default: '#f5b301', description: 'Color de las estrellas llenas (--mk-star-color).', control: { kind: 'color' }, css: '--mk-star-color' },
    { name: 'emptyColor', type: 'string', default: '#3f3f46', description: 'Color de las estrellas vacías (--mk-star-empty).', control: { kind: 'color' }, css: '--mk-star-empty' },
    { name: 'name', type: 'string', default: null, description: 'Nombre del campo en el formulario.' },
    { name: 'label', type: 'string', default: 'Valoración', description: 'Nombre accesible del grupo.' },
    { name: 'labels', type: 'string[]', default: null, description: 'Un texto por estrella (por defecto Mala → Excelente).' },
  ],
};

export default spec;
