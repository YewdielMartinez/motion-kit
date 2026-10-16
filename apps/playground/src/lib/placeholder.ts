/** Neutral demo artwork: a flat card with a label, as an inline SVG data URI (no third-party images). */
const TONES: Array<[string, string]> = [
  ['#111111', '#ffffff'],
  ['#ececec', '#111111'],
  ['#2b2b2b', '#f4f4f4'],
  ['#f6f6f6', '#2b2b2b'],
  ['#6b6b6b', '#ffffff'],
];

export function placeholder(label: string, index = 0, width = 800, height = 600) {
  const [bg, fg] = TONES[index % TONES.length]!;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'>` +
    `<rect width='100%' height='100%' fill='${bg}'/>` +
    `<text x='50%' y='54%' text-anchor='middle' font-family='Helvetica, Arial, sans-serif' font-size='${Math.round(height / 6)}' letter-spacing='-4' fill='${fg}'>${label}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const PROJECTS = ['Orbit', 'Lumen', 'Atlas', 'Nova', 'Pulse', 'Vesta', 'Kite'];
