import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'thickness', type: 'number', default: 48, description: 'Grosor del cristal plano: cuánto se desplaza lo que hay detrás.', control: { kind: 'range', min: 0, max: 160, step: 1, unit: 'px' }, attr: 'thickness' },
    { name: 'bezel', type: 'number', default: 36, description: 'Ancho del borde curvo que refracta (se ajusta al radio de las esquinas).', control: { kind: 'range', min: 2, max: 80, step: 1, unit: 'px' }, attr: 'bezel' },
    { name: 'ior', type: 'number', default: 1.9, description: 'Índice de refracción: 1 es aire; más alto, más curva la luz.', control: { kind: 'range', min: 1, max: 3, step: 0.05 }, attr: 'ior' },
    { name: 'surface', type: '"squircle" | "circle" | "concave" | "lip"', default: 'squircle', description: 'Perfil del borde: squircle, círculo, cóncavo o labio.', control: { kind: 'select', options: ['squircle', 'circle', 'concave', 'lip'] }, attr: 'surface' },
    { name: 'scale', type: 'number', default: 1, description: 'Multiplica el desplazamiento físico.', control: { kind: 'range', min: 0, max: 2, step: 0.05 }, attr: 'scale' },
    { name: 'blur', type: 'number', default: 0.6, description: 'Desenfoque del fondo antes de curvarlo.', control: { kind: 'range', min: 0, max: 8, step: 0.1, unit: 'px' }, attr: 'blur' },
    { name: 'specularOpacity', type: 'number', default: 0.6, description: 'Intensidad del brillo del canto.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'specular-opacity' },
    { name: 'specularSaturation', type: 'number', default: 4, description: 'Saturación de lo que se ve en el canto iluminado.', control: { kind: 'range', min: 0, max: 12, step: 0.5 }, attr: 'specular-saturation' },
    { name: 'lightAngle', type: 'number', default: 60, description: 'Dirección de la luz del canto, en grados.', control: { kind: 'range', min: 0, max: 180, step: 5, unit: '°' }, attr: 'light-angle' },
    { name: 'tint', type: 'string (color CSS)', default: 'var(--mk-bg)', description: 'Color del tinte (--mk-liquid-tint); por defecto el fondo del tema.', control: { kind: 'color' }, css: '--mk-liquid-tint' },
    { name: 'tintOpacity', type: 'number', default: 0.16, description: 'Opacidad del tinte, de 0 a 1 (--mk-liquid-tint-opacity).', control: { kind: 'range', min: 0, max: 1, step: 0.01 }, css: '--mk-liquid-tint-opacity' },
    { name: 'fallback', type: '"auto" | "force"', default: 'auto', description: 'auto refracta en Chromium y desenfoca en el resto; force usa siempre el desenfoque.', control: { kind: 'select', options: ['auto', 'force'] }, attr: 'fallback' },
    { name: 'radius', type: 'number', default: null, description: 'Radio de las esquinas en px; por defecto, el border-radius calculado.' },
    { name: 'movable', type: 'boolean', default: false, description: 'Lente: se arrastra con el puntero y con las flechas dentro de su contenedor.' },
    { name: 'label', type: 'string', default: 'Lente de cristal', description: 'Nombre accesible de la lente movible.' },
    { name: 'onMove', type: '(position: { x: number; y: number }) => void', default: null, description: 'La lente se movió; también emite mk:move.' },
    { name: 'variant', type: '"pill" | "button" | "circle" | "card"', default: null, description: 'Forma: añade .mk-liquid-glass--<variant>; button pulsa y brilla al pasar.' },
    { name: 'as', type: 'string', default: 'div', description: 'Etiqueta que se renderiza (button, a, label…).' },
    { name: 'unstyled', type: 'boolean', default: false, description: 'Sin las clases del kit: tú pones los estilos.' },
    { name: 'instanceRef', type: 'Ref<LiquidGlassInstance>', default: null, description: 'El motor vivo: moveTo(), refresh(), setOptions(), mode.' },
    { name: 'children', type: 'ReactNode', default: null, description: 'Contenido sobre el cristal.' },
  ],
};

export default spec;
