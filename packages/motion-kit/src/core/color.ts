/*
 * Colour model for the colour components. HSVA is the working space (h 0–360,
 * s and v 0–100, a 0–1): the saturation × brightness area and the hue slider
 * map onto it directly. Parses #rgb, #rgba, #rrggbb, #rrggbbaa, rgb()/rgba()
 * and hsl()/hsla() (comma or space syntax, optional "/ alpha"); formats hex,
 * rgb or hsl (alpha only when below 1). A grey keeps the hue it is given, so
 * dragging through grey never resets the hue.
 */

export interface Hsva {
  /** 0–360. */
  h: number;
  /** 0–100. */
  s: number;
  /** 0–100. */
  v: number;
  /** 0–1. */
  a: number;
}

export interface Rgba {
  /** 0–255. */
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface Hsla {
  h: number;
  /** 0–100. */
  s: number;
  l: number;
  a: number;
}

export type ColorFormat = 'hex' | 'rgb' | 'hsl';
export type ColorChannel = 'hue' | 'saturation' | 'brightness' | 'lightness' | 'red' | 'green' | 'blue' | 'alpha';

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

export const CHANNEL_RANGE: Record<ColorChannel, [number, number]> = {
  hue: [0, 360],
  saturation: [0, 100],
  brightness: [0, 100],
  lightness: [0, 100],
  red: [0, 255],
  green: [0, 255],
  blue: [0, 255],
  alpha: [0, 1],
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
/** Two decimals: enough for a lossless 8-bit round trip, without float noise (31.999…). */
const tidy = (n: number) => Math.round(n * 100) / 100;
const wrapHue = (h: number) => {
  const hue = ((h % 360) + 360) % 360;
  return hue === 0 && h > 0 ? 360 : hue;
};

const hsva = (h: number, s: number, v: number, a: number): Hsva => ({
  h: tidy(clamp(h, 0, 360)),
  s: tidy(clamp(s, 0, 100)),
  v: tidy(clamp(v, 0, 100)),
  a: Math.round(clamp(a, 0, 1) * 1000) / 1000,
});

/** HSVA → RGBA (channels 0–255, unrounded). */
export function hsvToRgb({ h, s, v, a }: Hsva): Rgba {
  const sat = s / 100;
  const val = v / 100;
  const f = (n: number) => {
    const k = (n + (h % 360) / 60) % 6;
    return val - val * sat * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return { r: f(5) * 255, g: f(3) * 255, b: f(1) * 255, a };
}

/** RGBA → HSVA; a grey keeps `hue` (and black keeps `saturation`) when given. */
export function rgbToHsv({ r, g, b, a }: Rgba, hue?: number, saturation?: number): Hsva {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let h = hue ?? 0;
  if (delta > 0) {
    if (max === red) h = 60 * (((green - blue) / delta) % 6);
    else if (max === green) h = 60 * ((blue - red) / delta + 2);
    else h = 60 * ((red - green) / delta + 4);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? (saturation ?? 0) : (delta / max) * 100;
  return hsva(h, s, max * 100, a);
}

export function hsvToHsl({ h, s, v, a }: Hsva): Hsla {
  const sat = s / 100;
  const val = v / 100;
  const l = val * (1 - sat / 2);
  const sl = l === 0 || l === 1 ? 0 : (val - l) / Math.min(l, 1 - l);
  return { h, s: sl * 100, l: l * 100, a };
}

export function hslToHsv({ h, s, l, a }: Hsla, saturation?: number): Hsva {
  const sat = s / 100;
  const light = l / 100;
  const v = light + sat * Math.min(light, 1 - light);
  const sv = v === 0 ? (saturation ?? 0) / 100 : 2 * (1 - light / v);
  return hsva(h, sv * 100, v * 100, a);
}

const number = (text: string, scale: number) => {
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value)) return Number.NaN;
  return text.trim().endsWith('%') ? (value / 100) * scale : value;
};

const alphaOf = (text: string | undefined) => (text === undefined ? 1 : clamp(number(text, 1), 0, 1));

const angle = (text: string) => {
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value)) return Number.NaN;
  if (/turn$/i.test(text)) return value * 360;
  if (/grad$/i.test(text)) return value * 0.9;
  if (/rad$/i.test(text)) return (value * 180) / Math.PI;
  return value;
};

/** "rgb(1, 2, 3)", "rgb(1 2 3 / 50%)" → its parts, or null. */
function args(text: string, name: string): string[] | null {
  const match = new RegExp(`^${name}a?\\(\\s*([^)]*)\\)$`, 'i').exec(text);
  if (!match) return null;
  const body = match[1]!.trim();
  const [main, slash] = body.split('/');
  const parts = main!.includes(',') ? main!.split(',').map((part) => part.trim()) : main!.trim().split(/\s+/);
  if (slash !== undefined) {
    if (main!.includes(',') || parts.length !== 3) return null;
    parts.push(slash.trim());
  }
  if (parts.length < 3 || parts.length > 4 || parts.some((part) => !part)) return null;
  return parts;
}

/**
 * Any colour the components accept, as HSVA; null when the text is not one.
 * `hue` is kept for greys (no hue of their own).
 */
export function parseColor(input: string | null | undefined, hue?: number): Hsva | null {
  const text = (input ?? '').trim().toLowerCase();
  if (!text) return null;
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (hex) {
    let digits = hex[1]!;
    if (digits.length <= 4) digits = [...digits].map((c) => c + c).join('');
    const channel = (i: number) => Number.parseInt(digits.slice(i, i + 2), 16);
    return rgbToHsv({ r: channel(0), g: channel(2), b: channel(4), a: digits.length === 8 ? channel(6) / 255 : 1 }, hue);
  }
  const rgb = args(text, 'rgb');
  if (rgb) {
    const [r, g, b] = rgb.slice(0, 3).map((part) => number(part, 255));
    const a = alphaOf(rgb[3]);
    if (![r, g, b, a].every(Number.isFinite)) return null;
    return rgbToHsv({ r: clamp(r!, 0, 255), g: clamp(g!, 0, 255), b: clamp(b!, 0, 255), a }, hue);
  }
  const hsl = args(text, 'hsl');
  if (hsl) {
    const h = angle(hsl[0]!);
    const s = Number.parseFloat(hsl[1]!);
    const l = Number.parseFloat(hsl[2]!);
    const a = alphaOf(hsl[3]);
    if (![h, s, l, a].every(Number.isFinite)) return null;
    const color = hslToHsv({ h: wrapHue(h), s: clamp(s, 0, 100), l: clamp(l, 0, 100), a });
    return color.s === 0 && hue !== undefined ? { ...color, h: hue } : color;
  }
  return null;
}

const DEFAULT: Hsva = { h: 0, s: 100, v: 100, a: 1 };

/** A colour option (text or HSVA) as HSVA; `fallback` (default red) when it cannot be read. */
export function toHsva(input: string | Hsva | null | undefined, fallback: Hsva = DEFAULT): Hsva {
  if (input && typeof input === 'object') return hsva(input.h, input.s, input.v, input.a ?? 1);
  return parseColor(input, fallback.h) ?? { ...fallback };
}

const byte = (n: number) => Math.round(clamp(n, 0, 255));
const hex2 = (n: number) => byte(n).toString(16).padStart(2, '0');
const short = (n: number) => String(Math.round(n * 100) / 100);

/** #rrggbb, or #rrggbbaa when translucent. */
export function toHex(color: Hsva): string {
  const { r, g, b, a } = hsvToRgb(color);
  const alpha = byte(a * 255);
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${alpha < 255 ? hex2(alpha) : ''}`;
}

/** The colour as CSS text: hex, "rgb(255 136 0 / 0.5)" or "hsl(32 100% 50%)". */
export function formatColor(color: Hsva, format: ColorFormat = 'hex'): string {
  if (format === 'rgb') {
    const { r, g, b, a } = hsvToRgb(color);
    return `rgb(${byte(r)} ${byte(g)} ${byte(b)}${a < 1 ? ` / ${short(a)}` : ''})`;
  }
  if (format === 'hsl') {
    const { h, s, l, a } = hsvToHsl(color);
    return `hsl(${Math.round(h) % 360} ${Math.round(s)}% ${Math.round(l)}%${a < 1 ? ` / ${short(a)}` : ''})`;
  }
  return toHex(color);
}

/** Same colour on screen (same 8-bit hex). */
export const sameColor = (a: Hsva, b: Hsva) => toHex(a) === toHex(b);

/** Relative luminance (WCAG), 0–1, ignoring alpha. */
export function luminance(color: Hsva): number {
  const { r, g, b } = hsvToRgb(color);
  const linear = (n: number) => {
    const c = n / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** One channel's value in its own range (CHANNEL_RANGE). */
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
      return tidy(hsvToHsl(color).l);
    default: {
      const rgb = hsvToRgb(color);
      return byte(channel === 'red' ? rgb.r : channel === 'green' ? rgb.g : rgb.b);
    }
  }
}

/** A copy with one channel changed (clamped to its range); the hue survives greys. */
export function setChannel(color: Hsva, channel: ColorChannel, value: number): Hsva {
  const [min, max] = CHANNEL_RANGE[channel];
  const next = clamp(value, min, max);
  switch (channel) {
    case 'hue':
      return hsva(next, color.s, color.v, color.a);
    case 'saturation':
      return hsva(color.h, next, color.v, color.a);
    case 'brightness':
      return hsva(color.h, color.s, next, color.a);
    case 'alpha':
      return hsva(color.h, color.s, color.v, next);
    case 'lightness': {
      const hsl = hsvToHsl(color);
      return { ...hslToHsv({ ...hsl, l: next }, color.s), h: color.h };
    }
    default: {
      const rgb = hsvToRgb(color);
      const key = channel === 'red' ? 'r' : channel === 'green' ? 'g' : 'b';
      return rgbToHsv({ ...rgb, [key]: next }, color.h, color.s);
    }
  }
}

/** What a channel's value reads as: "210°", "64 %", "136". */
export function channelText(channel: ColorChannel, value: number, format?: Intl.NumberFormat): string {
  const shown = (n: number) => (format ? format.format(n) : String(Math.round(n)));
  if (channel === 'hue') return `${shown(value)}°`;
  if (channel === 'alpha') return `${shown(value * 100)} %`;
  if (channel === 'red' || channel === 'green' || channel === 'blue') return shown(value);
  return `${shown(value)} %`;
}

const rgbText = (color: Hsva) => formatColor(color, 'rgb');

/** A slider track for `channel` at `color`: the channel's whole range, the other channels fixed. */
export function channelGradient(color: Hsva, channel: ColorChannel, direction = 'to right'): string {
  const opaque = { ...color, a: 1 };
  let stops: string[];
  if (channel === 'hue') stops = [0, 60, 120, 180, 240, 300, 360].map((h) => rgbText({ h, s: 100, v: 100, a: 1 }));
  else if (channel === 'alpha') stops = [rgbText({ ...opaque, a: 0 }), rgbText(opaque)];
  else if (channel === 'lightness') stops = [0, 50, 100].map((l) => rgbText(setChannel(opaque, 'lightness', l)));
  else {
    const [min, max] = CHANNEL_RANGE[channel];
    stops = [setChannel(opaque, channel, min), setChannel(opaque, channel, max)].map(rgbText);
  }
  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}

/** The saturation (x) × brightness (y) square at hue `h`. */
export const areaBackground = (h: number) =>
  `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${Math.round(h) % 360} 100% 50%))`;
