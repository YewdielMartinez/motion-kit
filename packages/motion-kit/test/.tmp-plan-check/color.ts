/*
 * Colour maths for the color components: parse CSS colours (hex, rgb(), hsl()),
 * convert between RGB, HSV and HSL and format them back. Channels: r/g/b 0–255,
 * h 0–360, s/v/l 0–100, alpha 0–1. HSV is the working space (color-area draws
 * saturation × brightness), and a grey keeps the hue it came from.
 */

export interface Hsva { h: number; s: number; v: number; a: number }
export interface Rgba { r: number; g: number; b: number; a: number }
export interface Hsla { h: number; s: number; l: number; a: number }
export type ColorFormat = 'hex' | 'rgb' | 'hsl';
export type ColorChannel = 'hue' | 'saturation' | 'brightness' | 'lightness' | 'red' | 'green' | 'blue' | 'alpha';

export const CHANNEL_RANGE: Record<ColorChannel, readonly [number, number]> = {
  hue: [0, 360],
  saturation: [0, 100],
  brightness: [0, 100],
  lightness: [0, 100],
  red: [0, 255],
  green: [0, 255],
  blue: [0, 255],
  alpha: [0, 1],
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const round = (n: number, places = 0) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

export function hsvToRgb({ h, s, v, a }: Hsva): Rgba {
  const sat = s / 100;
  const val = v / 100;
  const k = (n: number) => (n + h / 60) % 6;
  const f = (n: number) => val - val * sat * Math.max(0, Math.min(k(n), 4 - k(n), 1));
  return { r: Math.round(f(5) * 255), g: Math.round(f(3) * 255), b: Math.round(f(1) * 255), a };
}

/** `hue` is kept when the colour has none (greys, black, white). */
export function rgbToHsv({ r, g, b, a }: Rgba, hue = 0): Hsva {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  let h = hue;
  if (d > 0) {
    if (max === R) h = 60 * (((G - B) / d) % 6);
    else if (max === G) h = 60 * ((B - R) / d + 2);
    else h = 60 * ((R - G) / d + 4);
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : (d / max) * 100, v: max * 100, a };
}

export function hsvToHsl({ h, s, v, a }: Hsva): Hsla {
  const S = s / 100;
  const V = v / 100;
  const l = V * (1 - S / 2);
  const sl = l === 0 || l === 1 ? 0 : (V - l) / Math.min(l, 1 - l);
  return { h, s: sl * 100, l: l * 100, a };
}

export function hslToHsv({ h, s, l, a }: Hsla): Hsva {
  const S = s / 100;
  const L = l / 100;
  const v = L + S * Math.min(L, 1 - L);
  return { h, s: v === 0 ? 0 : 2 * (1 - L / v) * 100, v: v * 100, a };
}

const HEX = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTION = /^(rgba?|hsla?)\(\s*([^)]*)\)$/i;

const alphaOf = (raw: string | undefined) => {
  if (raw === undefined) return 1;
  const n = raw.endsWith('%') ? Number.parseFloat(raw) / 100 : Number.parseFloat(raw);
  return Number.isFinite(n) ? clamp(n, 0, 1) : Number.NaN;
};

/** A CSS colour (#rgb, #rgba, #rrggbb, #rrggbbaa, rgb()/rgba(), hsl()/hsla()) or null. `hue` survives greys. */
export function parseColor(input: string, hue = 0): Hsva | null {
  const text = input.trim().toLowerCase();
  const hex = HEX.exec(text);
  if (hex) {
    let digits = hex[1]!;
    if (digits.length <= 4) digits = [...digits].map((c) => c + c).join('');
    const n = (i: number) => Number.parseInt(digits.slice(i, i + 2), 16);
    return rgbToHsv({ r: n(0), g: n(2), b: n(4), a: digits.length === 8 ? round(n(6) / 255, 3) : 1 }, hue);
  }
  const fn = FUNCTION.exec(text);
  if (!fn) return null;
  const parts = fn[2]!.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const a = alphaOf(parts[3]);
  if (Number.isNaN(a)) return null;
  if (fn[1]!.startsWith('rgb')) {
    const channel = (raw: string) => (raw.endsWith('%') ? (Number.parseFloat(raw) / 100) * 255 : Number.parseFloat(raw));
    const [r, g, b] = parts.slice(0, 3).map(channel) as [number, number, number];
    if (![r, g, b].every(Number.isFinite)) return null;
    return rgbToHsv({ r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255), a }, hue);
  }
  const h = Number.parseFloat(parts[0]!.replace(/deg$/, ''));
  const s = Number.parseFloat(parts[1]!);
  const l = Number.parseFloat(parts[2]!);
  if (![h, s, l].every(Number.isFinite)) return null;
  return hslToHsv({ h: ((h % 360) + 360) % 360, s: clamp(s, 0, 100), l: clamp(l, 0, 100), a });
}

const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

/** #rrggbb, or #rrggbbaa when the colour is translucent (or `alpha` is true). */
export function toHex(color: Hsva, alpha = color.a < 1): string {
  const { r, g, b, a } = hsvToRgb(color);
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${alpha ? hex2(a * 255) : ''}`;
}

export function formatColor(color: Hsva, format: ColorFormat = 'hex'): string {
  if (format === 'hex') return toHex(color);
  const a = round(color.a, 2);
  const tail = a < 1 ? ` / ${a}` : '';
  if (format === 'rgb') {
    const { r, g, b } = hsvToRgb(color);
    return `rgb(${r} ${g} ${b}${tail})`;
  }
  const { h, s, l } = hsvToHsl(color);
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%${tail})`;
}

const RGB_KEY = { red: 'r', green: 'g', blue: 'b' } as const;

export function getChannel(color: Hsva, channel: ColorChannel): number {
  switch (channel) {
    case 'hue':
      return color.h;
    case 'saturation':
      return color.s;
    case 'brightness':
      return color.v;
    case 'alpha':
      return color.a;
    case 'lightness':
      return hsvToHsl(color).l;
    default:
      return hsvToRgb(color)[RGB_KEY[channel]];
  }
}

export function setChannel(color: Hsva, channel: ColorChannel, value: number): Hsva {
  const [min, max] = CHANNEL_RANGE[channel];
  const n = clamp(value, min, max);
  switch (channel) {
    case 'hue':
      return { ...color, h: n };
    case 'saturation':
      return { ...color, s: n };
    case 'brightness':
      return { ...color, v: n };
    case 'alpha':
      return { ...color, a: n };
    case 'lightness':
      return { ...hslToHsv({ ...hsvToHsl(color), l: n }), h: color.h };
    default:
      return rgbToHsv({ ...hsvToRgb(color), [RGB_KEY[channel]]: n }, color.h);
  }
}

/** The track of a channel slider at the current colour (hue: the full rainbow). */
export function channelGradient(color: Hsva, channel: ColorChannel, direction = 'to right'): string {
  const [min, max] = CHANNEL_RANGE[channel];
  const base: Hsva = channel === 'hue' ? { h: 0, s: 100, v: 100, a: 1 } : { ...color, a: channel === 'alpha' ? color.a : 1 };
  const steps = channel === 'hue' ? 7 : channel === 'lightness' ? 3 : 2;
  const stops = Array.from({ length: steps }, (_, i) => formatColor(setChannel(base, channel, min + ((max - min) * i) / (steps - 1)), 'rgb'));
  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}

/** Background of a saturation (x) × brightness (y) area at `hue`. */
export const areaBackground = (hue: number) =>
  `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${Math.round(hue)} 100% 50%))`;

/** WCAG relative luminance (0 black … 1 white), alpha ignored. */
export function luminance(color: Hsva): number {
  const { r, g, b } = hsvToRgb(color);
  const lin = (c: number) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Two colours are the same once rounded to what the eye (and hex) can tell apart. */
export const sameColor = (a: Hsva, b: Hsva) => toHex(a, true) === toHex(b, true);

/** A colour given as text or HSVA (a copy); text that does not parse gives `fallback`. */
export function toHsva(color: string | Hsva | null | undefined, fallback: Hsva = { h: 0, s: 100, v: 100, a: 1 }): Hsva {
  if (typeof color === 'string') return parseColor(color, fallback.h) ?? { ...fallback };
  return color ? { ...color } : { ...fallback };
}

/** Spanish names of the channels (accessible names of the sliders). */
export const CHANNEL_LABELS: Record<ColorChannel, string> = {
  hue: 'Tono',
  saturation: 'Saturación',
  brightness: 'Brillo',
  lightness: 'Luminosidad',
  red: 'Rojo',
  green: 'Verde',
  blue: 'Azul',
  alpha: 'Opacidad',
};

/** A channel value as people read it: "210°", "64 %", "136". Pass numberFormat(root, …) for the page language. */
export function channelText(channel: ColorChannel, value: number, format: Intl.NumberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 })): string {
  if (channel === 'hue') return `${format.format(value)}°`;
  if (channel === 'alpha') return `${format.format(value * 100)} %`;
  if (channel === 'red' || channel === 'green' || channel === 'blue') return format.format(value);
  return `${format.format(value)} %`;
}
