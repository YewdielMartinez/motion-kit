/** Fictional projects and focal lengths for the demo. All the art is drawn here as inline SVG. */
const art = (defs: string, body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1600' height='1200' viewBox='0 0 960 720'><defs>${defs}</defs>${body}</svg>`)}`;
const fade = (id: string, ...stops: string[]) =>
  `<linearGradient id='${id}' x1='0' y1='0' x2='0' y2='1'>${stops.map((color, i) => `<stop offset='${i / (stops.length - 1)}' stop-color='${color}'/>`).join('')}</linearGradient>`;
const times = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');

const room = art(
  fade('w', '#d9ccb6', '#c4b49c') + fade('f', '#7c5a3e', '#513824') + fade('g', '#5f7f58', '#2f4a36') + fade('s', '#8d8f8f', '#6c6e6f') +
    `<linearGradient id='b' x1='1' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff6e2' stop-opacity='.5'/><stop offset='1' stop-color='#fff6e2' stop-opacity='0'/></linearGradient>`,
  `<rect width='960' height='720' fill='url(#w)'/><rect x='150' y='118' width='580' height='84' fill='#2a2119'/><rect x='160' y='128' width='180' height='64' fill='url(#g)'/><rect x='350' y='128' width='180' height='64' fill='url(#g)'/><rect x='540' y='128' width='180' height='64' fill='url(#g)'/>
  <rect x='792' y='150' width='168' height='420' fill='#2a2119'/><rect x='804' y='164' width='156' height='400' fill='url(#g)'/><path d='M804 400 L960 330 V564 H804Z' fill='#3e6a44'/><path d='M0 560 L420 130 H960 V190 L330 560Z' fill='url(#b)'/>
  <rect y='560' width='960' height='160' fill='url(#f)'/>${times(9, (i) => `<path d='M${i * 130 - 60} 720 L${i * 96 + 90} 560' stroke='#3f2b1b' stroke-width='2' opacity='.55'/>`)}
  <path d='M120 668 Q470 590 860 656 L900 700 H90Z' fill='#d9d0c1'/><path d='M640 360 Q700 170 800 240 Q836 268 838 300' fill='none' stroke='#a98a4b' stroke-width='6'/><path d='M640 360 L640 560' stroke='#a98a4b' stroke-width='6'/><path d='M812 312 Q838 268 868 312Z' fill='#bb9446'/>
  <rect x='230' y='440' width='400' height='106' rx='26' fill='url(#s)'/><rect x='204' y='470' width='66' height='96' rx='22' fill='#7b7d7e'/><rect x='596' y='470' width='66' height='96' rx='22' fill='#7b7d7e'/><rect x='262' y='508' width='340' height='62' rx='18' fill='#9a9c9c'/>
  <rect x='282' y='436' width='84' height='84' rx='14' fill='#e8decc' transform='rotate(-7 324 478)'/><rect x='392' y='432' width='84' height='84' rx='14' fill='#d6c8ae' transform='rotate(4 434 474)'/><rect x='496' y='436' width='84' height='84' rx='14' fill='#e8decc' transform='rotate(8 538 478)'/>
  <rect x='330' y='590' width='250' height='40' rx='8' fill='#6e4a2c'/><rect x='346' y='630' width='14' height='34' fill='#4a311d'/><rect x='550' y='630' width='14' height='34' fill='#4a311d'/><rect x='344' y='620' width='90' height='70' rx='14' fill='#a65c34'/><rect x='470' y='620' width='90' height='70' rx='14' fill='#b4653a'/>`,
);
const lookout = art(
  fade('s', '#27314f', '#7d6a86', '#ec9a63', '#f8c88a') + fade('h', '#3a3a4c', '#1c1c28') + fade('g', '#ffd896', '#f09a4e'),
  `<rect width='960' height='720' fill='url(#s)'/><circle cx='700' cy='372' r='58' fill='#ffe3b0' opacity='.9'/><path d='M0 470 Q220 370 460 430 T960 390 V720 H0Z' fill='#4a4560'/><path d='M0 560 Q300 450 560 520 T960 500 V720 H0Z' fill='url(#h)'/>
  <path d='M180 360 H820 L800 382 H200Z' fill='#d7d2cb'/><rect x='260' y='382' width='470' height='96' fill='url(#g)'/>${times(8, (i) => `<rect x='${260 + i * 66}' y='382' width='6' height='96' fill='#3a3028'/>`)}<path d='M210 478 H780 L764 502 H226Z' fill='#bdb7ad'/><path d='M300 502 L340 620 H392 L360 502Z' fill='#2c2a36'/><path d='M640 502 L660 590 H700 L690 502Z' fill='#2c2a36'/>`,
);
const woven = art(
  fade('s', '#efe9dd', '#dcd2bf') + fade('g', '#cfc3ad', '#a99a80'),
  `<rect width='960' height='720' fill='url(#s)'/><rect y='560' width='960' height='160' fill='url(#g)'/>${times(13, (i) => `<path d='M${40 + i * 72} 572 Q480 ${10 + Math.abs(i - 6) * 26} ${920 - i * 72} 572' fill='none' stroke='#8d5f36' stroke-width='9' opacity='${0.5 + (i % 2) * 0.45}'/>`)}<path d='M0 572 H960' stroke='#6e4a2c' stroke-width='6'/><ellipse cx='480' cy='640' rx='300' ry='26' fill='#6e5a44' opacity='.28'/><rect x='470' y='524' width='12' height='44' rx='6' fill='#2d2a26'/><circle cx='476' cy='514' r='9' fill='#2d2a26'/>`,
);
const ribbon = art(
  fade('s', '#8fb6d0', '#dfeaee', '#f6e6d2') + fade('a', '#f4efe6', '#d6cdbe'),
  `<rect width='960' height='720' fill='url(#s)'/><circle cx='210' cy='190' r='70' fill='#fff6df' opacity='.85'/>${times(19, (i) => `<path d='M320 ${70 + i * 32} q70 ${i % 2 ? 22 : -22} 140 0 v22 q-70 ${i % 2 ? 22 : -22} -140 0Z' fill='${i % 2 ? '#2f3b46' : 'url(#a)'}'/>`)}${times(15, (i) => `<path d='M540 ${198 + i * 32} q75 ${i % 2 ? -22 : 22} 150 0 v22 q-75 ${i % 2 ? -22 : 22} -150 0Z' fill='${i % 2 ? 'url(#a)' : '#34424e'}'/>`)}<path d='M0 660 Q300 620 960 650 V720 H0Z' fill='#3f4a4e'/>`,
);
const canyon = art(
  fade('s', '#f4d3a8', '#f7e9d0') + fade('r', '#b85c35', '#7d3a22') + fade('l', '#d07a48', '#96492b') + fade('p', '#8cc4d0', '#3f8496'),
  `<rect width='960' height='720' fill='url(#s)'/><path d='M0 120 L180 170 L250 300 L330 340 L380 520 H0Z' fill='url(#r)'/><path d='M960 90 L780 160 L730 280 L640 330 L590 520 H960Z' fill='url(#l)'/>${times(6, (i) => `<path d='M0 ${190 + i * 56} Q${150 + i * 28} ${200 + i * 56} ${270 + i * 20} ${230 + i * 52}' stroke='#6a2f1b' stroke-width='3' fill='none' opacity='.45'/>`)}
  <rect y='510' width='960' height='210' fill='#c98a58'/><rect x='250' y='420' width='470' height='14' fill='#e9e0d2'/><rect x='270' y='434' width='430' height='84' fill='#ffd896'/>${times(7, (i) => `<rect x='${270 + i * 71}' y='434' width='5' height='84' fill='#4a3524'/>`)}<rect x='240' y='518' width='490' height='12' fill='#e9e0d2'/><rect x='300' y='552' width='380' height='92' rx='6' fill='url(#p)'/><path d='M340 566 H640' stroke='#d4eef3' stroke-width='3' opacity='.7'/>`,
);
const glass = art(
  fade('s', '#5f86aa', '#a6c6d9', '#e1ebed') + fade('g', '#6d97b6', '#c7dee4') + fade('p', '#b9bcbc', '#8a8e90'),
  `<rect width='960' height='720' fill='url(#s)'/><path d='M0 520 Q240 470 480 500 T960 480 V720 H0Z' fill='#55716a'/><rect x='150' y='170' width='660' height='360' fill='url(#g)'/><path d='M150 400 L380 170 H560 L150 530Z' fill='#fff' opacity='.2'/><path d='M560 530 L810 290 V400 L700 530Z' fill='#fff' opacity='.14'/>${times(12, (i) => `<rect x='${150 + i * 60}' y='170' width='3' height='360' fill='#23353f' opacity='.75'/>`)}${times(6, (i) => `<rect x='150' y='${170 + i * 60}' width='663' height='3' fill='#23353f' opacity='.75'/>`)}<rect x='130' y='150' width='700' height='22' fill='#e6e8e6'/><rect y='530' width='960' height='190' fill='url(#p)'/>${times(3, (i) => `<rect x='${320 + i * 150}' y='${512 - i * 2}' width='9' height='24' rx='4' fill='#2a2f33'/><circle cx='${324 + i * 150}' cy='${505 - i * 2}' r='6' fill='#2a2f33'/>`)}`,
);
const timber = art(
  fade('s', '#c6d7cf', '#eef0e6') + fade('w', '#b57f4b', '#7f5430') + fade('g', '#ffdda3', '#f2a95c') + fade('t', '#567a5a', '#2f4d3a'),
  `<rect width='960' height='720' fill='url(#s)'/><ellipse cx='110' cy='410' rx='130' ry='190' fill='url(#t)'/><ellipse cx='860' cy='400' rx='120' ry='210' fill='url(#t)'/><path d='M170 300 L480 110 L790 300Z' fill='#3d2c20'/><rect x='200' y='300' width='560' height='300' fill='url(#w)'/>${times(29, (i) => `<rect x='${200 + i * 20}' y='300' width='9' height='300' fill='#5c3a21' opacity='.62'/>`)}<rect x='410' y='380' width='140' height='220' fill='url(#g)'/><rect x='250' y='370' width='110' height='104' fill='url(#g)' opacity='.8'/><rect x='600' y='370' width='110' height='104' fill='url(#g)' opacity='.8'/><rect y='600' width='960' height='120' fill='#6d7f60'/><path d='M410 600 L350 720 H610 L550 600Z' fill='#d9d2c2'/>`,
);

export const PROJECTS = [
  { value: 'mirador', label: 'Casa Mirador', meta: '2019', image: lookout, alt: 'Casa volada de hormigón sobre las colinas al atardecer', place: 'Vivienda en ladera', text: 'Un voladizo de hormigón que mira al valle.' },
  { value: 'tejido', label: 'Pabellón Tejido', meta: '2020', image: woven, alt: 'Bóveda de listones de madera entrelazados', place: 'Pabellón temporal', text: 'Listones curvados que se cruzan sin clavos.' },
  { value: 'cinta', label: 'Torres Cinta', meta: '2021', image: ribbon, alt: 'Dos torres de bandas onduladas contra el cielo', place: 'Uso mixto', text: 'Dos torres que ondulan al subir.' },
  { value: 'canada', label: 'Residencia Cañada', meta: '2023', image: canyon, alt: 'Casa baja iluminada entre paredes de roca roja', place: 'Vivienda en el desierto', text: 'Una línea baja entre paredes de roca.' },
  { value: 'sala', label: 'Sala Serena', meta: '2024', image: room, alt: 'Salón luminoso con sofá gris, alfombra y lámpara de arco', place: 'Interiorismo', text: 'Luz cenital y materiales que envejecen bien.' },
  { value: 'vidrio', label: 'Museo de Vidrio', meta: '2025', image: glass, alt: 'Caja de vidrio que refleja el cielo sobre una plaza', place: 'Equipamiento cultural', text: 'Una caja que desaparece contra el cielo.' },
  { value: 'madera', label: 'Casa Madera', meta: '2026', image: timber, alt: 'Fachada de lamas de madera con ventanas iluminadas', place: 'Vivienda en el bosque', text: 'Lamas de madera local y luz cálida.' },
];

/** Focal lengths: f/ in the small text, no index. */
export const FOCALS = [
  { value: '14', label: '14 mm', meta: 'f/2.8' }, { value: '24', label: '24 mm', meta: 'f/1.4' }, { value: '28', label: '28 mm', meta: 'f/2' },
  { value: '35', label: '35 mm', meta: 'f/1.4' }, { value: '50', label: '50 mm', meta: 'f/1.2' }, { value: '85', label: '85 mm', meta: 'f/1.4' },
  { value: '105', label: '105 mm', meta: 'f/2' }, { value: '135', label: '135 mm', meta: 'f/2' }, { value: '200', label: '200 mm', meta: 'f/2.8' },
].map((focal) => ({ ...focal, index: '' }));

export const SENSORS = [
  { value: '1', label: 'Formato completo' },
  { value: '1.5', label: 'APS-C (×1,5)' },
  { value: '2', label: 'Micro 4/3 (×2)' },
];

/** Diagonal angle of view of a full-frame sensor, in whole degrees. */
export const angleOf = (millimetres: number) => String(Math.round((2 * Math.atan(21.63 / millimetres) * 180) / Math.PI));
export const pad = (position: number) => String(position).padStart(2, '0');
