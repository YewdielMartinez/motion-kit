/*
 * Liquid glass optics, shared by liquid-glass and glass-switch.
 *
 * Ported from archisvaze/liquid-glass (MIT, © 2026 Archis Vaze): a glass
 * surface is described by a height function across its bezel (0 = outer edge,
 * 1 = where the flat top begins). Snell's law with the refractive index gives,
 * for each point of the bezel, how far a ray coming from behind is bent — the
 * refraction profile. The profile is written into a displacement map (R = x
 * shift, G = y shift, 128 = none) that follows the element's rounded rectangle,
 * and a specular map lights the rim on the side facing the light. An SVG filter
 * (blur → displacement → saturation → specular) applies both to the backdrop.
 *
 * Everything here is pure except the canvas encoding (mapsFor), which is cached
 * per geometry and capped in resolution so a large card stays cheap.
 */

export type LiquidSurface = 'squircle' | 'circle' | 'concave' | 'lip';

/** Height of the glass across the bezel (x: 0 at the edge → 1 inside). */
export const SURFACES: Record<LiquidSurface, (x: number) => number> = {
  squircle: (x) => Math.pow(1 - Math.pow(1 - x, 4), 0.25),
  circle: (x) => Math.sqrt(1 - (1 - x) * (1 - x)),
  concave: (x) => 1 - Math.sqrt(1 - (1 - x) * (1 - x)),
  lip: (x) => {
    const convex = Math.pow(1 - Math.pow(1 - Math.min(x * 2, 1), 4), 0.25);
    const concave = 1 - Math.sqrt(1 - (1 - x) * (1 - x)) + 0.1;
    const t = 6 * x ** 5 - 15 * x ** 4 + 10 * x ** 3;
    return convex * (1 - t) + concave * t;
  },
};

export const isSurface = (value: unknown): value is LiquidSurface => typeof value === 'string' && Object.hasOwn(SURFACES, value);

/**
 * Lateral shift (px) of a ray crossing the glass at each of `samples` points of
 * the bezel. `thickness` is the flat glass depth, `bezel` the width of the
 * curved rim; both in px. Total internal reflection leaves a sample at 0.
 */
export function refractionProfile(thickness: number, bezel: number, surface: LiquidSurface | ((x: number) => number), ior: number, samples = 128): Float64Array {
  const height = typeof surface === 'function' ? surface : SURFACES[surface] ?? SURFACES.squircle;
  const eta = 1 / Math.max(1, ior);
  const profile = new Float64Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = i / samples;
    const y = height(x);
    const dx = x < 1 ? 0.0001 : -0.0001;
    const slope = (height(x + dx) - y) / dx;
    const length = Math.sqrt(slope * slope + 1);
    // Surface normal (pointing out of the glass) and the refracted ray of a vertical one.
    const nx = -slope / length;
    const ny = -1 / length;
    const k = 1 - eta * eta * (1 - ny * ny);
    if (k < 0 || !Number.isFinite(k)) continue;
    const root = Math.sqrt(k);
    const rx = -(eta * ny + root) * nx;
    const ry = eta - (eta * ny + root) * ny;
    const shift = rx * ((y * bezel + thickness) / ry);
    profile[i] = Number.isFinite(shift) ? shift : 0;
  }
  return profile;
}

/** The largest |shift| of a profile (the displacement scale), at least 1e-6. */
export function maxShift(profile: ArrayLike<number>) {
  let max = 0;
  for (let i = 0; i < profile.length; i++) max = Math.max(max, Math.abs(profile[i]!));
  return max || 1e-6;
}

export interface MapGeometry {
  width: number;
  height: number;
  /** Corner radius in px (clamped to half the short side). */
  radius: number;
  /** Width of the curved rim in px. */
  bezel: number;
}

/** Walk the pixels of the rim of a rounded rectangle: fn(index, cos, sin, fromSide, edgeOpacity). */
function eachRimPixel({ width: w, height: h, radius, bezel }: MapGeometry, fn: (index: number, cos: number, sin: number, fromSide: number, opacity: number) => void) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const rSq = r * r;
  const r1 = r + 1;
  const r1Sq = r1 * r1;
  const inner = Math.max(r - bezel, 0);
  const innerSq = inner * inner;
  const wB = w - r * 2;
  const hB = h - r * 2;
  for (let y1 = 0; y1 < h; y1++) {
    const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0;
    for (let x1 = 0; x1 < w; x1++) {
      const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0;
      const dSq = x * x + y * y;
      if (dSq > r1Sq || dSq < innerSq) continue;
      const dist = Math.sqrt(dSq);
      if (dist === 0) continue;
      // Antialias the outermost pixel.
      const opacity = dSq < rSq ? 1 : 1 - (dist - r) / (r1 - r);
      if (opacity <= 0) continue;
      fn(y1 * w + x1, x / dist, y / dist, r - dist, opacity);
    }
  }
}

/** RGBA pixels of the displacement map (R = x, G = y; 128 = no shift). */
export function displacementPixels(geometry: MapGeometry, profile: ArrayLike<number>, max = maxShift(profile)): Uint8ClampedArray {
  const { width: w, height: h, bezel } = geometry;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 128;
    data[i + 1] = 128;
    data[i + 3] = 255;
  }
  const samples = profile.length;
  eachRimPixel(geometry, (index, cos, sin, fromSide, opacity) => {
    const sample = Math.max(0, Math.min(((fromSide / bezel) * samples) | 0, samples - 1));
    const shift = profile[sample] ?? 0;
    const dx = (-cos * shift) / max;
    const dy = (-sin * shift) / max;
    data[index * 4] = (128 + dx * 127 * opacity + 0.5) | 0;
    data[index * 4 + 1] = (128 + dy * 127 * opacity + 0.5) | 0;
  });
  return data;
}

/**
 * RGBA pixels of the specular map: a thin rim, brightest where its normal faces
 * the light (`angle` in radians, both sides of the axis).
 */
export function specularPixels(geometry: MapGeometry, angle = Math.PI / 3): Uint8ClampedArray {
  const data = new Uint8ClampedArray(geometry.width * geometry.height * 4);
  const lx = Math.cos(angle);
  const ly = Math.sin(angle);
  eachRimPixel(geometry, (index, cos, sin, fromSide, opacity) => {
    const facing = Math.abs(cos * lx - sin * ly);
    const edge = Math.sqrt(Math.max(0, 1 - (1 - fromSide) ** 2));
    const coefficient = facing * edge;
    const value = (255 * coefficient) | 0;
    data[index * 4] = value;
    data[index * 4 + 1] = value;
    data[index * 4 + 2] = value;
    data[index * 4 + 3] = (value * coefficient * opacity) | 0;
  });
  return data;
}

export interface GlassShape {
  /** Size of the element in CSS px. */
  width: number;
  height: number;
  radius: number;
  thickness: number;
  bezel: number;
  ior: number;
  surface: LiquidSurface;
  /** Light direction in degrees (0 = from the right, 90 = from the top). */
  lightAngle: number;
}

/** Bezel the shape can actually hold: inside the corner and the short side. */
export function fitBezel(shape: Pick<GlassShape, 'width' | 'height' | 'radius' | 'bezel'>) {
  return Math.max(1, Math.min(shape.bezel, shape.radius - 1, Math.min(shape.width, shape.height) / 2 - 1));
}

export interface GlassMaps {
  /** Data URLs for feImage. */
  displacement: string;
  specular: string;
  /** feDisplacementMap scale before the user's multiplier (the profile's max shift). */
  scale: number;
  width: number;
  height: number;
}

/** Larger maps are drawn smaller and stretched by feImage (the rim is smooth). */
export const MAX_MAP_PIXELS = 160_000;
const CACHE_LIMIT = 24;
const cache = new Map<string, GlassMaps>();

export const shapeKey = (s: GlassShape) =>
  [s.width, s.height, s.radius, s.thickness, s.bezel, s.ior, s.surface, s.lightAngle].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)).join('|');

/** Resolution a map is drawn at (≤ MAX_MAP_PIXELS, same aspect). */
export function mapResolution(width: number, height: number, limit = MAX_MAP_PIXELS) {
  const area = width * height;
  const factor = area > limit ? Math.sqrt(limit / area) : 1;
  return { width: Math.max(2, Math.round(width * factor)), height: Math.max(2, Math.round(height * factor)), factor };
}

const encode = (width: number, height: number, pixels: Uint8ClampedArray): string | null => {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const image = context.createImageData(width, height);
    image.data.set(pixels);
    context.putImageData(image, 0, 0);
    const url = canvas.toDataURL('image/png');
    return url.startsWith('data:image/png') ? url : null;
  } catch {
    return null;
  }
};

/**
 * Displacement and specular maps for a shape, as data URLs (null without a 2D
 * canvas). Identical shapes share one encoding.
 */
export function mapsFor(shape: GlassShape): GlassMaps | null {
  const key = shapeKey(shape);
  const hit = cache.get(key);
  if (hit) {
    // Most recently used goes last.
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const { width, height, factor } = mapResolution(shape.width, shape.height);
  const radius = Math.min(shape.radius, shape.width / 2, shape.height / 2);
  const bezel = fitBezel({ ...shape, radius });
  const profile = refractionProfile(shape.thickness, bezel, shape.surface, shape.ior);
  const max = maxShift(profile);
  const geometry = { width, height, radius: radius * factor, bezel: bezel * factor };
  const displacement = encode(width, height, displacementPixels(geometry, profile, max));
  if (!displacement) return null;
  const specular = encode(width, height, specularPixels({ ...geometry, bezel: geometry.bezel * 2.5 }, (shape.lightAngle * Math.PI) / 180));
  if (!specular) return null;
  const maps = { displacement, specular, scale: max, width: shape.width, height: shape.height };
  cache.set(key, maps);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  return maps;
}

/** Forget every cached map (tests, or after a memory warning). */
export function clearMapCache() {
  cache.clear();
}

/**
 * SVG filters inside `backdrop-filter` render only in Chromium (Chrome, Edge,
 * Brave, Arc, Opera). Elsewhere the glass falls back to blur + saturate.
 */
export function supportsLiquidGlass(): boolean {
  if (typeof navigator === 'undefined' || typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  if (!CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: Array<{ brand: string }> } }).userAgentData?.brands;
  if (Array.isArray(brands) && brands.length) return brands.some(({ brand }) => /chromium/i.test(brand));
  const agent = navigator.userAgent ?? '';
  return /\b(?:Chrome|Chromium)\/\d+/.test(agent) && !/\b(?:Firefox|FxiOS|CriOS|EdgiOS)\//.test(agent);
}

const SVG = 'http://www.w3.org/2000/svg';

export interface FilterLook {
  /** Gaussian blur of the backdrop before refraction (px). */
  blur: number;
  /** Multiplier on the physical displacement. */
  scale: number;
  specularOpacity: number;
  specularSaturation: number;
}

export interface GlassFilter {
  readonly id: string;
  readonly svg: SVGSVGElement;
  /** New maps (size or shape changed). */
  setMaps(maps: GlassMaps | null): void;
  /** Blur, displacement multiplier and specular, without new maps. */
  setLook(look: FilterLook): void;
  remove(): void;
}

const node = <K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number>, parent?: Element) => {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  parent?.append(element);
  return element;
};

/**
 * A hidden <svg> holding one liquid glass filter, appended to `host`
 * (document.body by default). Reference it with `backdrop-filter: url(#id)`.
 */
export function createGlassFilter(id: string, look: FilterLook, host: Element = document.body): GlassFilter {
  const svg = node('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', 'color-interpolation-filters': 'sRGB', 'data-mk-liquid-svg': '' });
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  const defs = node('defs', {}, svg);
  const filter = node('filter', { id, x: '0%', y: '0%', width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' }, defs);
  const blur = node('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: look.blur, result: 'blurred' }, filter);
  const displacementImage = node('feImage', { x: 0, y: 0, width: 1, height: 1, preserveAspectRatio: 'none', result: 'displacement' }, filter);
  const displace = node('feDisplacementMap', { in: 'blurred', in2: 'displacement', scale: 0, xChannelSelector: 'R', yChannelSelector: 'G', result: 'displaced' }, filter);
  const saturate = node('feColorMatrix', { in: 'displaced', type: 'saturate', values: look.specularSaturation, result: 'saturated' }, filter);
  const specularImage = node('feImage', { x: 0, y: 0, width: 1, height: 1, preserveAspectRatio: 'none', result: 'specular' }, filter);
  node('feComposite', { in: 'saturated', in2: 'specular', operator: 'in', result: 'rim' }, filter);
  const fade = node('feComponentTransfer', { in: 'specular', result: 'shine' }, filter);
  const alpha = node('feFuncA', { type: 'linear', slope: look.specularOpacity }, fade);
  node('feBlend', { in: 'rim', in2: 'displaced', mode: 'normal', result: 'lit' }, filter);
  node('feBlend', { in: 'shine', in2: 'lit', mode: 'normal' }, filter);
  host.append(svg);

  let maps: GlassMaps | null = null;
  let current = look;
  const applyScale = () => displace.setAttribute('scale', String(maps ? Number((maps.scale * current.scale).toFixed(3)) : 0));
  return {
    id,
    svg,
    setMaps(next) {
      maps = next;
      for (const [image, url] of [
        [displacementImage, next?.displacement],
        [specularImage, next?.specular],
      ] as const) {
        if (url) image.setAttribute('href', url);
        else image.removeAttribute('href');
        image.setAttribute('width', String(next?.width ?? 1));
        image.setAttribute('height', String(next?.height ?? 1));
      }
      applyScale();
    },
    setLook(next) {
      current = next;
      blur.setAttribute('stdDeviation', String(next.blur));
      saturate.setAttribute('values', String(next.specularSaturation));
      alpha.setAttribute('slope', String(next.specularOpacity));
      applyScale();
    },
    remove() {
      svg.remove();
    },
  };
}
