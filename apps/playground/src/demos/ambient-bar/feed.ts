/** Fictional catalogue for the ambient-bar demo: every poster is drawn here, as inline SVG. */
const data = (width: number, height: number, body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${body}</svg>`)}`;

const poster = (top: string, bottom: string, art: string) =>
  data(300, 420, `<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${top}'/><stop offset='1' stop-color='${bottom}'/></linearGradient></defs><rect width='300' height='420' fill='url(#g)'/>${art}`);

const ART = {
  cobre: poster('#ff2d55', '#7a0026', "<circle cx='150' cy='150' r='92' fill='#ffc24b'/><path d='M0 270 Q75 230 150 270 T300 270 V420 H0Z' fill='#a3002f'/><path d='M0 320 Q75 285 150 320 T300 320 V420 H0Z' fill='#4d0018'/>"),
  neon: poster('#2b00ff', '#ff00a8', "<circle cx='150' cy='170' r='80' fill='#00e5ff'/><g stroke='#fff' stroke-opacity='.55' stroke-width='3'><path d='M0 280H300M0 320H300M0 370H300M150 250 L0 420M150 250 L300 420M150 250 V420M150 250 L80 420M150 250 L220 420'/></g>"),
  faro: poster('#001a66', '#0091ff', "<path d='M150 120 L300 40 V200Z' fill='#ffe14d' opacity='.85'/><path d='M126 330 L138 120 H162 L174 330Z' fill='#fff'/><rect x='134' y='180' width='32' height='28' fill='#ff3b30'/><path d='M0 330 Q150 290 300 330 V420 H0Z' fill='#00133f'/>"),
  jardin: poster('#00c853', '#003d1f', "<g fill='#d4ff00'><circle cx='80' cy='120' r='36'/><circle cx='220' cy='90' r='24'/><circle cx='190' cy='220' r='44'/></g><g stroke='#00ffa3' stroke-width='8' fill='none'><path d='M80 156 V420M220 114 V420M190 264 V420'/></g><circle cx='190' cy='220' r='18' fill='#ff2d9b'/>"),
  vidrio: poster('#b100ff', '#ff4fa3', "<g fill='#fff' fill-opacity='.8'><path d='M150 90 C210 150 210 240 150 300 C90 240 90 150 150 90Z'/></g><g fill='#ffd1ec' fill-opacity='.7'><path d='M60 170 C130 170 150 220 150 300 C90 280 60 240 60 170Z'/><path d='M240 170 C170 170 150 220 150 300 C210 280 240 240 240 170Z'/></g><circle cx='150' cy='230' r='16' fill='#3c0066'/>"),
  ambar: poster('#ffb300', '#ff5400', "<circle cx='88' cy='112' r='50' fill='#fff3b0'/><path d='M0 260 Q110 170 200 250 T300 230 V420 H0Z' fill='#d94400'/><path d='M0 340 Q120 270 220 330 T300 320 V420 H0Z' fill='#8c2600'/>"),
  hielo: poster('#00e5ff', '#0047ab', "<g fill='#fff' fill-opacity='.85'><path d='M150 60 L230 240 H70Z'/></g><g fill='#7df9ff' fill-opacity='.8'><path d='M60 160 L130 330 H0Z'/><path d='M240 180 L300 330 H180Z'/></g><path d='M0 320 H300 V420 H0Z' fill='#00296b'/>"),
  kilometro: poster('#ff3d00', '#1a0a00', "<path d='M120 170 H180 L300 420 H0Z' fill='#262626'/><g fill='#ffd60a'><rect x='146' y='200' width='8' height='30'/><rect x='144' y='260' width='12' height='44'/><rect x='141' y='340' width='18' height='64'/></g><circle cx='150' cy='130' r='56' fill='#ffd60a'/>"),
  cometas: poster('#0b0033', '#ff2f92', "<g stroke-linecap='round' stroke-width='10'><path d='M40 70 L170 170' stroke='#ffe600'/><path d='M130 40 L240 130' stroke='#00f0ff'/><path d='M20 190 L120 270' stroke='#ff7a00'/></g><g fill='#fff'><circle cx='170' cy='170' r='12'/><circle cx='240' cy='130' r='10'/><circle cx='120' cy='270' r='9'/></g><path d='M0 350 Q150 310 300 350 V420 H0Z' fill='#16003d'/>"),
  verbena: poster('#00d9b5', '#006d77', "<circle cx='214' cy='104' r='52' fill='#ffef5e'/><path d='M0 300 Q150 240 300 300 V420 H0Z' fill='#ff5c8a'/><g stroke='#033' stroke-width='9' fill='none' stroke-linecap='round'><path d='M96 300 Q104 200 150 150'/><path d='M150 150 Q104 130 70 170M150 150 Q120 110 92 112M150 150 Q190 130 212 170'/></g>"),
  lima: poster('#c6ff00', '#32a800', "<circle cx='150' cy='190' r='120' fill='#f4ff81'/><g stroke='#1b5e20' stroke-width='7'><path d='M150 70 V310M30 190 H270M66 106 L234 274M234 106 L66 274'/></g><circle cx='150' cy='190' r='120' fill='none' stroke='#1b5e20' stroke-width='12'/>"),
  sombra: poster('#ff6a00', '#5f00d6', "<g fill='#1a0033'><path d='M0 420 V250 L60 200 L120 260 L180 170 L240 240 L300 190 V420Z'/></g><circle cx='210' cy='104' r='42' fill='#fff1a8'/>"),
};

export interface Poster {
  id: keyof typeof ART;
  title: string;
  meta: string;
  art: string;
}

const entry = (id: Poster['id'], title: string, meta: string): Poster => ({ id, title, meta, art: ART[id] });

export const POSTERS: Poster[] = [
  entry('cobre', 'Marea de cobre', 'Serie · Drama'),
  entry('neon', 'Neón 88', 'Película · Ciencia ficción'),
  entry('faro', 'El faro mudo', 'Serie · Misterio'),
  entry('jardin', 'Jardín eléctrico', 'Documental'),
  entry('vidrio', 'Orquídea de vidrio', 'Película · Romance'),
  entry('ambar', 'Dunas de ámbar', 'Serie · Aventura'),
  entry('hielo', 'Hielo azul', 'Película · Suspenso'),
  entry('kilometro', 'Kilómetro nueve', 'Serie · Crimen'),
  entry('cometas', 'Cometas de agosto', 'Película · Comedia'),
  entry('verbena', 'Isla Verbena', 'Serie · Comedia'),
  entry('lima', 'Sombra de lima', 'Documental'),
  entry('sombra', 'Sierra violeta', 'Película · Drama'),
];

export const byId = (id: string) => POSTERS.find((item) => item.id === id);

export const CLIPS = [
  { id: 'neon', time: '0:32', title: 'El salto de Neón 88' },
  { id: 'jardin', time: '0:18', title: 'Una noche en el jardín' },
  { id: 'cometas', time: '0:45', title: 'Tomas falsas' },
  { id: 'ambar', time: '0:27', title: 'Rodaje en las dunas' },
  { id: 'hielo', time: '0:51', title: 'La escena del lago' },
  { id: 'vidrio', time: '0:22', title: 'Primer vistazo' },
] as const;

export const SAVED_AT_START: string[] = ['neon', 'ambar'];

/** Original avatar: a wink on a dusk gradient. */
export const AVATAR = data(
  64,
  64,
  "<defs><linearGradient id='a' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#7c5cff'/><stop offset='1' stop-color='#ff5fa2'/></linearGradient></defs><rect width='64' height='64' fill='url(#a)'/><path d='M0 46 Q20 34 32 44 T64 40 V64 H0Z' fill='#2a1a6e' fill-opacity='.55'/><circle cx='22' cy='26' r='4.5' fill='#fff'/><path d='M38 26h9' stroke='#fff' stroke-width='4.5' stroke-linecap='round'/>",
);

export const TABS = [
  { value: 'inicio', label: 'Inicio', icon: 'home' },
  { value: 'clips', label: 'Clips', icon: 'video_library', badge: 3 },
  { value: 'buscar', label: 'Buscar', icon: 'search' },
  { value: 'perfil', label: 'Mi perfil', avatar: AVATAR },
];

export const ROOM_TABS = [
  { value: 'ver', label: 'Ver', icon: 'play_circle' },
  { value: 'capitulos', label: 'Capítulos', icon: 'format_list_bulleted' },
  { value: 'audio', label: 'Audio', icon: 'graphic_eq' },
  { value: 'ajustes', label: 'Ajustes', icon: 'tune' },
];

export const ROOM_NOTES: Record<string, string> = {
  ver: 'Reproduciendo: la barra toma la luz de la pantalla.',
  capitulos: 'Ocho capítulos de unos 40 minutos.',
  audio: 'Español, con subtítulos.',
  ajustes: 'Calidad automática.',
};

export const ROOM_SOURCES = [
  { value: 'trailer', label: 'Tráiler (lienzo animado)' },
  { value: 'neon', label: 'Cartel: Neón 88' },
  { value: 'cobre', label: 'Cartel: Marea de cobre' },
  { value: 'jardin', label: 'Cartel: Jardín eléctrico' },
];

const PALETTES = [
  ['#ff2d55', '#ff9f0a', '#ffd60a', '#ff375f'],
  ['#0a84ff', '#5e2bff', '#bf5af2', '#00e5ff'],
  ['#30d158', '#00c7be', '#d4ff00', '#0a84ff'],
  ['#ff2d9b', '#7c3aed', '#ff7a00', '#ffd60a'],
];

const parse = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const mix = (from: string, to: string, amount: number) => {
  const a = parse(from);
  const b = parse(to);
  return `rgb(${a.map((channel, i) => Math.round(channel + (b[i]! - channel) * amount)).join(' ')})`;
};

/** A fictional trailer: four lights drifting across the frame, the palette turning every few seconds. */
export function drawTrailer(context: CanvasRenderingContext2D, width: number, height: number, seconds: number) {
  const scene = seconds / 4;
  const from = PALETTES[Math.floor(scene) % PALETTES.length]!;
  const to = PALETTES[(Math.floor(scene) + 1) % PALETTES.length]!;
  const blend = Math.min(1, (scene % 1) * 2);
  context.fillStyle = '#05060a';
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'lighter';
  from.forEach((color, i) => {
    const x = width * (0.125 + i * 0.25) + Math.sin(seconds * 0.7 + i * 1.7) * width * 0.08;
    const y = height * 0.5 + Math.cos(seconds * 0.9 + i * 2.3) * height * 0.22;
    const light = context.createRadialGradient(x, y, 0, x, y, width * 0.34);
    light.addColorStop(0, mix(color, to[i]!, blend));
    light.addColorStop(1, 'rgb(0 0 0)');
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
  });
  context.globalCompositeOperation = 'source-over';
}

/** Runs the trailer while the canvas is on screen; a single still frame under reduced motion. Returns the stop. */
export function runTrailer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const { width, height } = canvas;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    drawTrailer(context, width, height, 1);
    return () => {};
  }
  let frame = 0;
  let last = 0;
  let inView = true;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    // Thirty frames are plenty for slow light.
    if (!inView || now - last < 33 || !canvas.checkVisibility({ visibilityProperty: true } as CheckVisibilityOptions)) return;
    last = now;
    drawTrailer(context, width, height, now / 1000);
  };
  drawTrailer(context, width, height, performance.now() / 1000);
  frame = requestAnimationFrame(loop);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? inView;
  });
  observer.observe(canvas);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}
