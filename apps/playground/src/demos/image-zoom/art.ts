/** Detailed demo artwork (inline SVG): patterns reach the edges so the frame/image counter-zoom reads. */
const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const chips = [[150, 150], [230, 135], [265, 205], [180, 230], [125, 215], [215, 285], [285, 265], [150, 290]]
  .map(([x, y], i) => `<ellipse cx='${x}' cy='${y}' rx='${11 + (i % 3) * 3}' ry='${9 + (i % 2) * 3}' transform='rotate(${i * 37} ${x} ${y})' fill='#4a2817'/>`)
  .join('');

const sprinkles = Array.from({ length: 42 }, (_, i) => {
  const x = (i * 97) % 400, y = (i * 61 + (i % 7) * 23) % 400, a = (i * 53) % 180;
  const fill = ['#e86a5c', '#f2c14e', '#6cb3a2', '#ffffff'][i % 4];
  return `<rect x='${x}' y='${y}' width='16' height='5' rx='2.5' transform='rotate(${a} ${x + 8} ${y + 2.5})' fill='${fill}'/>`;
}).join('');

export const cookieArt = uri(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'>` +
  `<rect width='400' height='400' fill='#f4dcb4'/>${sprinkles}` +
  `<circle cx='206' cy='218' r='150' fill='#00000014'/>` +
  `<circle cx='200' cy='210' r='150' fill='#c98a4b'/>` +
  `<circle cx='200' cy='210' r='150' fill='none' stroke='#a9692f' stroke-width='10' stroke-dasharray='3 14' stroke-linecap='round'/>` +
  `<circle cx='176' cy='178' r='96' fill='#d89c5c' opacity='.6'/>${chips}` +
  `<path d='M300 110 l18 -10 l4 16 z M92 300 l14 6 l-10 12 z' fill='#a9692f'/>` +
  `</svg>`,
);

export const cakeArt = uri(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'>` +
  `<defs><pattern id='s' width='28' height='28' patternUnits='userSpaceOnUse' patternTransform='rotate(35)'><rect width='14' height='28' fill='#f6c1cc'/><rect x='14' width='14' height='28' fill='#fbd8df'/></pattern></defs>` +
  `<rect width='400' height='400' fill='url(#s)'/>` +
  `<ellipse cx='200' cy='330' rx='150' ry='26' fill='#ffffff'/><ellipse cx='200' cy='326' rx='132' ry='18' fill='#e9e4ef'/>` +
  `<rect x='92' y='196' width='216' height='126' rx='14' fill='#7a3b2e'/>` +
  `<rect x='92' y='236' width='216' height='18' fill='#f7efe6'/><rect x='92' y='280' width='216' height='16' fill='#f7efe6'/>` +
  `<path d='M92 210 v-28 q0 -22 22 -22 h172 q22 0 22 22 v28 q-14 0 -14 14 t-14 -14 q-12 0 -12 22 t-14 -22 q-14 0 -14 10 t-14 -10 q-16 0 -16 26 t-16 -26 q-12 0 -12 12 t-14 -12 q-14 0 -14 20 t-14 -20 q-12 0 -12 8 t-14 -8 z' fill='#fff4f0'/>` +
  `<circle cx='200' cy='138' r='22' fill='#d6283a'/><path d='M204 118 q10 -30 34 -38' stroke='#3f6b3a' stroke-width='5' fill='none' stroke-linecap='round'/>` +
  `<circle cx='192' cy='130' r='6' fill='#ffffff' opacity='.55'/>` +
  `<g fill='#e86a5c'><circle cx='130' cy='174' r='5'/><circle cx='170' cy='168' r='5'/><circle cx='236' cy='170' r='5'/><circle cx='272' cy='176' r='5'/></g>` +
  `</svg>`,
);

export const ART = [['Cookies', cookieArt], ['Specialty', cakeArt]] as const;
