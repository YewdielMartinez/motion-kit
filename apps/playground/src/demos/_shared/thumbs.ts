/** Small illustrative thumbnails as inline SVG (no third-party images). */
const svg = (body: string, bg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 180'><rect width='320' height='180' fill='${bg}'/>${body}</svg>`)}`;

export const THUMBS = {
  curves: svg("<path d='M20 150 C90 150 110 30 300 30' fill='none' stroke='#1f3a2c' stroke-width='10' stroke-linecap='round'/><circle cx='300' cy='30' r='12' fill='#f2b84b'/>", '#cfe3d4'),
  grid: svg("<g fill='#2a2f45'><rect x='40' y='35' width='70' height='50' rx='12'/><rect x='125' y='35' width='70' height='50' rx='12' opacity='.55'/><rect x='210' y='35' width='70' height='50' rx='12' opacity='.3'/><rect x='40' y='100' width='155' height='45' rx='12' opacity='.75'/><rect x='210' y='100' width='70' height='45' rx='12' opacity='.45'/></g>", '#dfe1f2'),
  sun: svg("<circle cx='230' cy='70' r='38' fill='#f08a4b'/><path d='M0 140 Q80 100 160 135 T320 125 V180 H0Z' fill='#7a4b33'/>", '#f6e3cf'),
};
