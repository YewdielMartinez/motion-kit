import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'state', type: '"idle" | "listening" | "speaking" | "thinking"', default: 'idle', description: 'idle respira despacio; listening junta las manchas en una columna (tu voz); speaking las abre con una onda (la del asistente); thinking es un brillo lento que las recorre.' },
    { name: 'level', type: 'number', default: 0, description: 'Nivel de la voz de 0 a 1: sube, aviva y acelera el aura. Cambia al instante y el dibujo lo sigue con ataque rápido y caída lenta.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'level' },
    { name: 'speed', type: 'number', default: 1, description: 'Multiplica la deriva propia de las manchas (0 = quietas salvo por la voz).', control: { kind: 'range', min: 0, max: 3, step: 0.1 }, attr: 'speed' },
    { name: 'expressiveness', type: 'number', default: 0.6, description: 'Cuánto deforma y hincha el nivel el aura: 0 solo cambia la altura, 1 hace que cada sílaba la estire y la ondule.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'expressiveness' },
    { name: 'intensity', type: 'number', default: 1, description: 'Opacidad general del aura.', control: { kind: 'range', min: 0, max: 1, step: 0.05 }, attr: 'intensity' },
    { name: 'height', type: 'number | string', default: 55, description: 'Altura máxima del aura respecto a su contenedor (un número son px; acepta cualquier longitud CSS).', control: { kind: 'range', min: 25, max: 100, step: 5, unit: '%' }, css: '--mk-voice-aura-height' },
    { name: 'colors', type: 'string[] | Partial<Record<state, string[]>>', default: null, description: 'Hasta tres colores CSS, para todos los estados o uno por estado. Por defecto, los roles del tema (acento, secundario y terciario).' },
    { name: 'visible', type: 'boolean', default: true, description: 'false la esconde hundiéndose con desenfoque; al volver a true sube desde abajo.' },
    { name: 'source', type: 'MediaStream | HTMLMediaElement | null', default: null, description: 'Un micrófono o un <audio>/<video> que suena: su volumen (RMS) mueve el nivel. Sus pistas siguen siendo tuyas.' },
    { name: 'instanceRef', type: 'MutableRefObject<VoiceAuraInstance | null>', default: null, description: 'La instancia: connectMicrophone(), connect(stream), connectElement(audio), disconnect(), setLevel(n), show(), hide().' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra para la capa del aura.' },
  ],
};

export default spec;
