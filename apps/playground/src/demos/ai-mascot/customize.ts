import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'state', type: '"idle" | "listening" | "thinking" | "typing" | "speaking" | "happy" | "error" | "sleeping"', default: 'idle', description: 'idle respira y parpadea; listening se inclina y abre los ojos; thinking mira arriba con un brillo que gira dentro; typing se funde en tres puntos; speaking se estira con la voz; happy salta y sonríe; error tiembla y se preocupa; sleeping cierra los ojos.' },
    { name: 'size', type: 'number', default: 148, description: 'Ancho y alto en px, desde un avatar de 32 hasta 200 o más. Aquí se usa grande; por defecto son 96.', control: { kind: 'range', min: 32, max: 200, step: 4, unit: 'px' }, attr: 'size' },
    { name: 'level', type: 'number', default: 0, description: 'Nivel de la voz de 0 a 1. En listening hincha el cuerpo y levanta las orejas; en speaking lo aplasta, lo estira y abre la boca. Para audio real usa setLevel(n) en cada frame.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'level' },
    { name: 'interactive', type: 'boolean', default: true, description: 'Lo convierte en un botón: se hunde al pulsar, salta, sonríe y dispara onPoke. Sin él es una imagen con role="img". Por defecto está apagado; esta demo lo enciende.', control: { kind: 'toggle' } },
    { name: 'follow', type: 'boolean', default: true, description: 'Los ojos siguen al puntero en idle y listening. Nunca con el dedo.', control: { kind: 'toggle' } },
    { name: 'blink', type: 'boolean', default: true, description: 'Parpadeos naturales a intervalos aleatorios.', control: { kind: 'toggle' } },
    { name: 'color1', type: 'string', default: '#3987e5', description: 'Primer color del cuerpo (--mk-ai-mascot-c1; por defecto --mk-chart-1).', control: { kind: 'color' }, css: '--mk-ai-mascot-c1' },
    { name: 'color2', type: 'string', default: '#9085e9', description: 'Segundo color del cuerpo (--mk-ai-mascot-c2; por defecto --mk-chart-7).', control: { kind: 'color' }, css: '--mk-ai-mascot-c2' },
    { name: 'color3', type: 'string', default: '#e87ba4', description: 'Tercer color del cuerpo (--mk-ai-mascot-c3; por defecto --mk-chart-5).', control: { kind: 'color' }, css: '--mk-ai-mascot-c3' },
    { name: 'colors', type: 'string[]', default: null, description: 'Hasta tres colores CSS para el cuerpo, en lugar de los de los gráficos.' },
    { name: 'labels', type: 'Partial<Record<state, string>>', default: null, description: 'El nombre accesible de cada estado. Por defecto en español («Asistente pensando»…).' },
    { name: 'onPoke', type: '() => void', default: null, description: 'Al pulsarlo, tocarlo, activarlo con Intro o Espacio, o al llamar a poke().' },
    { name: 'onStateChange', type: '(state, previous) => void', default: null, description: 'Al cambiar de estado. También el evento mk:state ({ state, previous }).' },
    { name: 'instanceRef', type: 'MutableRefObject<AiMascotInstance | null>', default: null, description: 'La instancia: setState(state), state, setLevel(n), level, poke(), set(opciones), destroy().' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la raíz.' },
  ],
};

export default spec;
