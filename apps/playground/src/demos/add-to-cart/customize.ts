import type { CustomizeSpec } from '../../lib/customize';

const spec: CustomizeSpec = {
  props: [
    { name: 'variant', type: '"box" | "dot"', default: 'box', description: 'Cómo viaja el producto: empacado en una caja o como un círculo. En la demo se cambia con las píldoras Caja / Círculo.' },
    { name: 'dot', type: '"plain" | "image"', default: 'plain', description: 'Variante círculo: liso, o con la foto del producto dentro.', control: { kind: 'select', options: ['plain', 'image'] }, attr: 'dot' },
    { name: 'dotSize', type: 'number', default: 28, description: 'Diámetro del círculo (con foto, 44 px si no se indica).', control: { kind: 'range', min: 12, max: 64, step: 2, unit: 'px' }, css: '--mk-cart-dot-size' },
    { name: 'dotColor', type: 'string', default: '#ffffff', description: 'Color del círculo (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-cart-dot-bg' },
    { name: 'dotDuration', type: 'number', default: 0.5, description: 'Duración del vuelo del círculo hasta el carrito.', control: { kind: 'range', min: 0.25, max: 1.5, step: 0.05, unit: 's' }, css: '--mk-cart-dot-duration' },
    { name: 'boxDuration', type: 'number', default: 0.62, description: 'Duración del vuelo de la caja (el empaque dura aparte).', control: { kind: 'range', min: 0.3, max: 1.5, step: 0.02, unit: 's' }, css: '--mk-cart-box-duration' },
    { name: 'boxColor', type: 'string', default: '#c99a62', description: 'Color del frente de la caja.', control: { kind: 'color' }, css: '--mk-cart-box' },
    { name: 'boxShadeColor', type: 'string', default: '#b0824d', description: 'Color de las solapas y del degradado de la caja.', control: { kind: 'color' }, css: '--mk-cart-box-shade' },
    { name: 'tapeColor', type: 'string', default: '#ffffff', description: 'Color de la cinta de la caja (por defecto --mk-accent).', control: { kind: 'color' }, css: '--mk-cart-tape' },
    { name: 'dotShadow', type: 'string', default: '0 6px 14px rgb(0 0 0 / 0.28)', description: 'Sombra del círculo (valor de box-shadow).', css: '--mk-cart-dot-shadow' },
    { name: 'target', type: 'HTMLElement | string', default: null, description: 'Dónde llega: un elemento, un selector o, por defecto, el primer [data-mk-cart-target] visible.' },
    { name: 'image', type: 'HTMLElement | string', default: null, description: 'La foto del producto: un elemento, un selector o el [data-mk-cart-image] del artículo.' },
    { name: 'quantity', type: 'number', default: 1, description: 'Unidades que suma cada clic.' },
    { name: 'count', type: 'number', default: null, description: 'Contador inicial del carrito (por defecto, el número de [data-mk-cart-count]).' },
    { name: 'label', type: 'string', default: 'Añadido al carrito', description: 'Anuncio accesible al llegar.' },
    { name: 'onAdd', type: '(count: number) => void', default: null, description: 'Al pulsar: el nuevo contador, al instante.' },
    { name: 'onLand', type: '(count: number) => void', default: null, description: 'Al terminar el vuelo.' },
  ],
};

export default spec;
