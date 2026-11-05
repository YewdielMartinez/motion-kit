import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'checked', type: 'boolean', default: null, description: 'Estado controlado; sin él, el interruptor guarda el suyo (defaultChecked).' },
    { name: 'defaultChecked', type: 'boolean', default: false, description: 'Estado inicial cuando no es controlado.' },
    { name: 'onChange', type: '(checked: boolean) => void', default: null, description: 'Se llama al cambiar, con clic, arrastre o Espacio; también se emite mk:change ({checked}).' },
    { name: 'size', type: '"sm" | "md" | "lg"', default: 'md', description: 'Tamaño: 44 × 26, 56 × 32 o 72 × 40 px.', control: { kind: 'select', options: ['sm', 'md', 'lg'] }, attr: 'size' },
    { name: 'icons', type: '"none" | "theme"', default: 'none', description: 'theme: sol en el pulgar apagado y luna encendido, con tono de día y de noche en la pista.', control: { kind: 'select', options: ['none', 'theme'] }, attr: 'icons' },
    { name: 'solid', type: 'boolean', default: false, description: 'El pulgar sigue sólido al pulsarlo, sin convertirse en lente de cristal.', control: { kind: 'toggle' }, attr: 'solid' },
    { name: 'duration', type: 'number', default: 0.5, description: 'Duración del deslizamiento al cambiar, en segundos.', control: { kind: 'range', min: 0.2, max: 1.2, step: 0.05, unit: 's' }, attr: 'duration' },
    { name: 'disabled', type: 'boolean', default: false, description: 'Desactiva el interruptor (y su casilla del formulario).', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'accent', type: 'color (CSS)', default: 'var(--mk-accent)', description: 'Color de la pista encendida (--mk-glass-switch-accent; por defecto el acento del tema).', control: { kind: 'color' }, css: '--mk-glass-switch-accent' },
    { name: 'thumbColor', type: 'color (CSS)', default: '#f2f2f2', description: 'Color del pulgar apagado (--mk-glass-switch-thumb-off).', control: { kind: 'color' }, css: '--mk-glass-switch-thumb-off' },
    { name: 'name', type: 'string', default: null, description: 'Nombre de la casilla en el formulario.', attr: 'name' },
    { name: 'value', type: 'string', default: 'on', description: 'Valor enviado cuando está encendido.' },
    { name: 'label', type: 'string', default: null, description: 'Nombre accesible si ningún <label> lo nombra.' },
    { name: 'required', type: 'boolean', default: false, description: 'La casilla es obligatoria en el formulario.' },
    { name: 'instanceRef', type: 'Ref<GlassSwitchInstance>', default: null, description: 'El motor vivo: setChecked(), toggle(), checked, input.' },
    { name: 'children', type: 'ReactNode', default: null, description: 'Etiqueta visible junto al interruptor; toda la fila lo activa.' },
  ],
};

export default spec;
