import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'defaultValue', type: 'number', default: 50, description: 'Valor inicial sin control (por defecto, el centro del rango).' },
    { name: 'value', type: 'number', default: null, description: 'Valor controlado; el arrastre lo sigue sin saltos.' },
    { name: 'min', type: 'number', default: 0, description: 'Valor mínimo.', control: { kind: 'range', min: 0, max: 50, step: 5 }, attr: 'min' },
    { name: 'max', type: 'number', default: 100, description: 'Valor máximo.', control: { kind: 'range', min: 60, max: 200, step: 10 }, attr: 'max' },
    { name: 'step', type: 'number', default: 1, description: 'Precisión del valor sin modo escalonado.', control: { kind: 'range', min: 1, max: 10, step: 1 }, attr: 'step' },
    { name: 'isStepped', type: 'boolean', default: false, description: 'Salta de paso en paso con marcas y un pequeño rebote en cada uno.', control: { kind: 'toggle' }, attr: 'is-stepped' },
    { name: 'stepSize', type: 'number', default: 10, description: 'Tamaño de cada paso en modo escalonado.', control: { kind: 'range', min: 5, max: 25, step: 5 }, attr: 'step-size' },
    { name: 'leftIcon', type: 'ReactNode', default: null, description: 'Icono inicial: nombre de Material Symbols (la demo usa volume_mute) o cualquier nodo; sin valor no hay icono.', control: { kind: 'text' }, attr: 'left-icon' },
    { name: 'rightIcon', type: 'ReactNode', default: null, description: 'Icono final: nombre de Material Symbols (la demo usa volume_up) o cualquier nodo; sin valor no hay icono.', control: { kind: 'text' }, attr: 'right-icon' },
    { name: 'maxOverflow', type: 'number', default: 50, description: 'Lo más que se estira la pista al pasar un extremo (0 lo desactiva).', control: { kind: 'range', min: 0, max: 120, step: 5, unit: 'px' }, attr: 'max-overflow' },
    { name: 'showValue', type: 'boolean', default: true, description: 'Muestra el valor, que rueda sus cifras al cambiar.', control: { kind: 'toggle' }, attr: 'show-value' },
    { name: 'valuePosition', type: '"side" | "top"', default: 'side', description: 'Valor junto a la pista o encima, siguiendo el final del relleno.', control: { kind: 'select', options: ['side', 'top'] }, attr: 'value-position' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Atenúa el control e ignora puntero y teclado.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'height', type: 'number | string', default: 8, description: 'Grosor de la pista en reposo (--mk-stretch-height).', control: { kind: 'range', min: 4, max: 20, step: 1, unit: 'px' }, css: '--mk-stretch-height' },
    { name: 'activeHeight', type: 'number | string', default: 16, description: 'Grosor al pasar el puntero, arrastrar o enfocar (--mk-stretch-height-active).', control: { kind: 'range', min: 8, max: 32, step: 1, unit: 'px' }, css: '--mk-stretch-height-active' },
    { name: 'trackColor', type: 'string', default: '#1a1a1a', description: 'Color de la pista; sin valor usa --mk-surface-4 (--mk-stretch-track).', control: { kind: 'color' }, css: '--mk-stretch-track' },
    { name: 'fillColor', type: 'string', default: '#ffffff', description: 'Color del relleno; sin valor usa --mk-accent (--mk-stretch-fill).', control: { kind: 'color' }, css: '--mk-stretch-fill' },
    { name: 'iconColor', type: 'string', default: '#a1a1a1', description: 'Color de los iconos; sin valor usa --mk-muted (--mk-stretch-icon).', control: { kind: 'color' }, css: '--mk-stretch-icon' },
    { name: 'label', type: 'string', default: null, description: 'Nombre accesible del input.' },
    { name: 'name', type: 'string', default: null, description: 'Nombre del campo en el formulario (el input nativo lleva el valor).' },
    { name: 'formatValue', type: '(value: number) => string', default: null, description: 'Texto del valor y de aria-valuetext.' },
    { name: 'onChange', type: '(value: number) => void', default: null, description: 'Cada cambio del valor (arrastre, teclas).' },
    { name: 'onCommit', type: '(value: number) => void', default: null, description: 'El valor se asienta: al soltar, con una tecla o con setValue.' },
    { name: 'instanceRef', type: 'MutableRefObject<StretchSliderInstance | null>', default: null, description: 'Instancia con setValue(value) y value.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra del contenedor.' },
  ],
};

export default spec;
