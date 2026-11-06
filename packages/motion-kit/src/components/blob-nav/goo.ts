import { gsap } from '../../core/gsap';

/*
 * Goo: the kit's liquid filter (motion/liquid.ts: blur + alpha threshold
 * 19·a − 9) as a per-instance helper for small controls. Shapes inside the
 * layer melt together while they are close; the threshold keeps their edges
 * where they were. The blur is tweened, not toggled: it grows as a move starts
 * (`warm`) and fades to 0 once the shapes have parted (`cool`), and then the
 * filter goes, so at rest the shapes are drawn sharp and anti-aliased.
 * Each instance owns its <svg> (inside `host`) and removes it on destroy.
 */

const SVG = 'http://www.w3.org/2000/svg';
let sequence = 0;

export interface Goo {
  readonly id: string;
  /** Blur in px the goo reaches when warm. */
  strength: number;
  /** Grow the blur to `strength` (the shapes start to melt). */
  warm(duration?: number): void;
  /** Fade the blur to 0 after `delay` s, then drop the filter. */
  cool(delay?: number, duration?: number): void;
  /** Drop the filter now. */
  off(): void;
  readonly active: boolean;
  destroy(): void;
}

/**
 * `layer` gets `filter: url(#id)` while the goo is warm. `margin` (px) is how far
 * shapes may travel outside the layer's box and still be drawn. `crisp` draws the
 * shapes themselves sharp over the goo, so only the necks between them melt: for
 * shapes of different colours, whose blurred colours would otherwise smear.
 */
export function createGoo(
  host: HTMLElement,
  layer: HTMLElement,
  { strength = 7, margin = 96, crisp = false }: { strength?: number; margin?: number; crisp?: boolean } = {},
): Goo {
  const id = `mk-goo-${++sequence}`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.dataset.mkGoo = '';
  Object.assign(svg.style, { position: 'absolute', width: '0', height: '0', overflow: 'hidden', pointerEvents: 'none' });
  const filter = document.createElementNS(SVG, 'filter');
  filter.id = id;
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const blur = document.createElementNS(SVG, 'feGaussianBlur');
  blur.setAttribute('in', 'SourceGraphic');
  blur.setAttribute('stdDeviation', '0');
  const matrix = document.createElementNS(SVG, 'feColorMatrix');
  matrix.setAttribute('type', 'matrix');
  matrix.setAttribute('values', '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9');
  filter.append(blur, matrix);
  if (crisp) {
    matrix.setAttribute('result', 'goo');
    const merge = document.createElementNS(SVG, 'feMerge');
    for (const input of ['goo', 'SourceGraphic']) {
      const node = document.createElementNS(SVG, 'feMergeNode');
      node.setAttribute('in', input);
      merge.append(node);
    }
    filter.append(merge);
  }
  const defs = document.createElementNS(SVG, 'defs');
  defs.append(filter);
  svg.append(defs);
  host.append(svg);

  const level = { blur: 0 };
  let tween: gsap.core.Tween | null = null;
  let active = false;
  const paint = () => blur.setAttribute('stdDeviation', level.blur.toFixed(2));
  /** The filter region: the layer's box plus `margin` on every side (fractions of the box). */
  const region = () => {
    const width = Math.max(1, layer.offsetWidth);
    const height = Math.max(1, layer.offsetHeight);
    filter.setAttribute('x', String(-margin / width));
    filter.setAttribute('y', String(-margin / height));
    filter.setAttribute('width', String(1 + (2 * margin) / width));
    filter.setAttribute('height', String(1 + (2 * margin) / height));
  };
  const off = () => {
    tween?.kill();
    tween = null;
    level.blur = 0;
    paint();
    active = false;
    layer.style.removeProperty('filter');
    if (layer.getAttribute('style') === '') layer.removeAttribute('style');
  };

  const goo: Goo = {
    id,
    strength,
    warm(duration = 0.12) {
      if (goo.strength <= 0) return;
      if (!active) {
        region();
        layer.style.filter = `url(#${id})`;
        active = true;
      }
      tween?.kill();
      tween = gsap.to(level, { blur: goo.strength, duration, ease: 'power2.out', onUpdate: paint });
    },
    cool(delay = 0, duration = 0.22) {
      if (!active) return;
      tween?.kill();
      tween = gsap.to(level, { blur: 0, delay, duration, ease: 'power1.in', onUpdate: paint, onComplete: off });
    },
    off,
    get active() {
      return active;
    },
    destroy() {
      off();
      svg.remove();
    },
  };
  return goo;
}
