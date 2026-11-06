import type { CustomizeSpec } from '../../lib/customize';

/*
 * InputOtp props. A colour's default here is only the swatch the panel starts on (the token as OLED
 * dark resolves it): untouched colours keep the theme token, in every theme. Timing props go to
 * attributes (the element recreates its engine and keeps the code); `caret` defaults to true, so the
 * Vanilla demo wires it from the mk:customize event instead of an attribute.
 */
const spec: CustomizeSpec = {
  props: [
    { name: 'length', type: 'number', default: 6, description: 'Número de huecos (1–16).', control: { kind: 'range', min: 4, max: 8, step: 1 }, attr: 'length' },
    { name: 'value', type: 'string', default: null, description: 'Código controlado: las cifras que llegan desde fuera caen con la cascada y las que se quitan se drenan.' },
    { name: 'defaultValue', type: 'string', default: '', description: 'Código inicial sin controlar; se pinta ya asentado.' },
    { name: 'onChange', type: '(code: string) => void', default: null, description: 'Cada edición, incluido el vaciado al final de un rechazo.' },
    { name: 'onComplete', type: '(code: string) => void', default: null, description: 'Una vez, cuando se llena el último hueco.' },
    { name: 'onStatusChange', type: '(status: "idle" | "error" | "success") => void', default: null, description: 'Cada cambio de estado, también la vuelta sola a "idle" al terminar un rechazo.' },
    {
      name: 'status',
      type: '"idle" | "error" | "success"',
      default: 'idle',
      description: 'error drena los huecos del último al primero con el tinte de peligro y limpia el código; success funde los rellenos en una sola mancha y bloquea el input.',
      control: { kind: 'select', options: ['idle', 'error', 'success'] },
      attr: 'status',
    },
    { name: 'mask', type: 'boolean', default: false, description: 'Un punto en lugar de cada cifra.', control: { kind: 'toggle' }, attr: 'mask' },
    { name: 'caret', type: 'boolean', default: true, description: 'Caret parpadeante en el hueco activo.', control: { kind: 'toggle' } },
    { name: 'disabled', type: 'boolean', default: false, description: 'Atenúa la fila e ignora la entrada.', control: { kind: 'toggle' }, attr: 'disabled' },
    { name: 'autoFocus', type: 'boolean', default: false, description: 'Enfoca el input al montar.' },
    { name: 'accentColor', type: 'string', default: '#ffffff', description: 'Relleno de una cifra asentada, anillo del hueco activo y mancha de éxito (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-otp-accent' },
    { name: 'inkColor', type: 'string', default: '#ffffff', description: 'Caret y tinte del hueco activo (por defecto --mk-text).', control: { kind: 'color' }, css: '--mk-otp-ink' },
    { name: 'slotColor', type: 'string', default: '#1a1a1a', description: 'Superficie de un hueco vacío (por defecto --mk-surface-4).', control: { kind: 'color' }, css: '--mk-otp-slot' },
    { name: 'digitColor', type: 'string', default: '#000000', description: 'Color de la cifra sobre el relleno (por defecto --mk-on-accent).', control: { kind: 'color' }, css: '--mk-otp-digit' },
    { name: 'dangerColor', type: 'string', default: '#ffb4ab', description: 'Anillo y relleno mientras el estado es error (por defecto --mk-error).', control: { kind: 'color' }, css: '--mk-otp-danger' },
    { name: 'slotSize', type: 'number', default: 44, description: 'Ancho del hueco en px; el alto y la cifra lo siguen.', control: { kind: 'range', min: 32, max: 64, step: 1, unit: 'px' }, css: '--mk-otp-size' },
    { name: 'gap', type: 'number', default: 8, description: 'Separación entre huecos en px.', control: { kind: 'range', min: 0, max: 20, step: 1, unit: 'px' }, css: '--mk-otp-gap' },
    { name: 'radius', type: 'number', default: 12, description: 'Radio de las esquinas en px, limitado a la mitad del hueco.', control: { kind: 'range', min: 0, max: 32, step: 1, unit: 'px' }, css: '--mk-otp-radius' },
    { name: 'bounce', type: 'number', default: 0.2, description: 'Rebote del resorte al asentarse una cifra (0 = amortiguamiento crítico).', control: { kind: 'range', min: 0, max: 0.9, step: 0.05 }, attr: 'bounce' },
    { name: 'settle', type: 'number', default: 0.3, description: 'Segundos que tarda una cifra en asentarse o drenarse.', control: { kind: 'range', min: 0.1, max: 1, step: 0.05, unit: 's' }, attr: 'settle' },
    { name: 'rise', type: 'number', default: 8, description: 'Píxeles que sube una cifra al entrar (0 = solo fundido).', control: { kind: 'range', min: 0, max: 24, step: 1, unit: 'px' }, attr: 'rise' },
    { name: 'cascade', type: 'number', default: 20, description: 'Milisegundos entre huecos cuando varias cifras entran o se drenan a la vez.', control: { kind: 'range', min: 0, max: 120, step: 5, unit: 'ms' }, attr: 'cascade' },
    { name: 'ariaLabel', type: 'string', default: 'Código de un solo uso', description: 'Nombre accesible del input (atributo label en <mk-input-otp>).' },
    { name: 'label', type: 'string', default: null, description: 'Alias anterior de ariaLabel; ariaLabel tiene prioridad.' },
    { name: 'name', type: 'string', default: null, description: 'Nombre del campo en el formulario.' },
    { name: 'required', type: 'boolean', default: false, description: 'Campo obligatorio en el formulario.' },
    { name: 'invalid', type: 'boolean', default: false, description: 'aria-invalid en el input: todos los huecos llevan el anillo de peligro.' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra de la raíz.' },
  ],
};

export default spec;
