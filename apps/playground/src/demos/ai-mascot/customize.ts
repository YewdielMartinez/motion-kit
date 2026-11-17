import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'state', type: '"idle" | "listening" | "thinking" | "typing" | "speaking" | "happy" | "error" | "sleeping"', default: 'idle', description: 'idle respira, parpadea y te sigue con la mirada; listening se inclina y recibe ondas de sonido; thinking enciende el núcleo y los destellos orbitan; typing se funde en tres bolitas; speaking pulsa con la voz; happy salta y suelta destellos; error tiembla y se tiñe; sleeping se aplana y respira lento.' },
    { name: 'character', type: '"jelly" | "blob"', default: 'jelly', description: 'jelly: una gelatina viva (por defecto). blob: el mochi con orejas de la primera versión. Cambia en vivo y conserva el estado.', control: { kind: 'select', options: ['jelly', 'blob'] }, attr: 'character' },
    { name: 'palette', type: '"aurora" | "candy" | "citrus" | "ocean" | "ember" | "theme"', default: 'aurora', description: 'Paleta con nombre, afinada para claro y oscuro. theme sigue los colores de gráfico del tema. Con colors se ignora.', control: { kind: 'select', options: ['aurora', 'candy', 'citrus', 'ocean', 'ember', 'theme'] }, attr: 'palette' },
    { name: 'size', type: 'number', default: 148, description: 'Ancho y alto en px, desde un avatar de 24 hasta 200 o más. Aquí se usa grande; por defecto son 96.', control: { kind: 'range', min: 24, max: 200, step: 4, unit: 'px' }, attr: 'size' },
    { name: 'level', type: 'number', default: 0, description: 'Nivel de la voz de 0 a 1. En listening hincha el cuerpo y enciende el núcleo; en speaking lo aplasta, lo estira, abre la boca y lanza ondas. Para audio real usa setLevel(n) en cada frame.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'level' },
    { name: 'wobble', type: 'number', default: 1, description: 'Cuánto tiembla la gelatina, de 0 (cuerpo quieto) a 2. Solo en jelly.', control: { kind: 'range', min: 0, max: 2, step: 0.1 }, attr: 'wobble' },
    { name: 'glow', type: 'number', default: 1, description: 'Intensidad del halo y de la luz interior, de 0 a 2. Solo en jelly.', control: { kind: 'range', min: 0, max: 2, step: 0.1 }, attr: 'glow' },
    { name: 'speed', type: 'number', default: 1, description: 'Ritmo de su vida (respiración, luz que fluye, parpadeos), de 0.25 a 3. Solo en jelly.', control: { kind: 'range', min: 0.25, max: 3, step: 0.05 }, attr: 'speed' },
    { name: 'interactive', type: 'boolean', default: true, description: 'Lo convierte en un botón: se hunde bajo el dedo, tiembla desde donde lo tocas, salta, sonríe y dispara onPoke. Sin él es una imagen con role="img". Por defecto está apagado; esta demo lo enciende.', control: { kind: 'toggle' } },
    { name: 'follow', type: 'boolean', default: true, description: 'Los ojos siguen al puntero en idle y listening. Nunca con el dedo.', control: { kind: 'toggle' } },
    { name: 'blink', type: 'boolean', default: true, description: 'Parpadeos naturales a intervalos aleatorios.', control: { kind: 'toggle' } },
    { name: 'color1', type: 'string', default: '#2dffb4', description: 'Primer color del cuerpo (--mk-ai-mascot-c1; con la paleta aurora en oscuro). Pisa la paleta.', control: { kind: 'color' }, css: '--mk-ai-mascot-c1' },
    { name: 'color2', type: 'string', default: '#1ea7ff', description: 'Segundo color del cuerpo (--mk-ai-mascot-c2; con la paleta aurora en oscuro). Pisa la paleta.', control: { kind: 'color' }, css: '--mk-ai-mascot-c2' },
    { name: 'color3', type: 'string', default: '#8a5cff', description: 'Tercer color del cuerpo (--mk-ai-mascot-c3; con la paleta aurora en oscuro). Pisa la paleta.', control: { kind: 'color' }, css: '--mk-ai-mascot-c3' },
    { name: 'colors', type: 'string[]', default: null, description: 'Hasta tres colores CSS para el cuerpo; ganan a palette.' },
    { name: 'labels', type: 'Partial<Record<state, string>>', default: null, description: 'El nombre accesible de cada estado. Por defecto en español («Asistente pensando»…).' },
    { name: 'onPoke', type: '() => void', default: null, description: 'Al pulsarlo, tocarlo, activarlo con Intro o Espacio, o al llamar a poke().' },
    { name: 'onStateChange', type: '(state, previous) => void', default: null, description: 'Al cambiar de estado. También el evento mk:state ({ state, previous }).' },
    { name: 'instanceRef', type: 'MutableRefObject<AiMascotInstance | null>', default: null, description: 'La instancia: setState(state), state, setLevel(n), level, poke(), set(opciones), character, destroy().' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
