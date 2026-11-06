import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'tilt', type: 'boolean', default: true, description: 'Inclina la tarjeta con un puntero fino.', control: { kind: 'toggle' }, attr: 'tilt' },
    { name: 'morph', type: 'boolean', default: true, description: 'Ola de color desde la esquina del logo hasta el degradado de la marca; apagado, el cambio es instantáneo.', control: { kind: 'toggle' }, attr: 'morph' },
    { name: 'waveDuration', type: 'number', default: 0.75, description: 'Segundos que tarda la ola en cubrir la tarjeta.', control: { kind: 'range', min: 0.2, max: 2, step: 0.05, unit: 's' }, attr: 'wave-duration' },
    { name: 'cardWidth', type: 'number', default: 352, description: 'Ancho de la tarjeta y de los campos en px.', control: { kind: 'range', min: 260, max: 440, step: 4, unit: 'px' }, css: '--mk-card-width' },
    { name: 'radius', type: 'number', default: 20, description: 'Radio de las esquinas de la tarjeta en px.', control: { kind: 'range', min: 8, max: 32, step: 1, unit: 'px' }, css: '--mk-card-radius' },
    { name: 'textColor', type: 'string', default: '#f2f3f5', description: 'Color del texto sobre la tarjeta, que es oscura en todos los temas.', control: { kind: 'color' }, css: '--mk-card-text' },
    { name: 'labels', type: 'CreditCardLabels', default: null, description: 'Textos de los campos, del marcador del titular y de los errores.' },
    { name: 'names', type: 'Partial<Record<CreditCardField, string>>', default: null, description: 'Nombres de formulario (por defecto cc-number, cc-name, cc-exp y cc-csc).' },
    { name: 'onChange', type: '(state: { brand: CardBrand; complete: boolean; valid: boolean }) => void', default: null, description: 'Cambio de marca, de completitud o de validez; nunca lleva datos de la tarjeta.' },
    { name: 'onComplete', type: '() => void', default: null, description: 'Cuando todos los campos pasan a ser válidos.' },
    { name: 'instanceRef', type: 'MutableRefObject<CreditCardInstance | null>', default: null, description: 'Instancia del motor: values, brand, valid, focus(), setValues() y flip().' },
    { name: 'className', type: 'string', default: null, description: 'Clases extra de la raíz.' },
  ],
};

export default spec;
