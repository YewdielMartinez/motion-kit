import { whileVisible } from './loop';

/*
 * How far an element has travelled through the viewport, 0 → 1, between two
 * ScrollTrigger-style positions ("<element edge> <viewport line>"), read from
 * its box every frame while it is near the screen. Siena's trackers read a
 * smooth-scrolled position (Lenis, .1 a frame); on a page that scrolls natively
 * the effects follow it exactly (lerp 1), so a picture never drifts behind its
 * frame — pass lerp .1 to smooth the effect alone. Parallax, depth grid and
 * frame zoom render from it.
 */

export interface ScrollTrackOptions {
  /** "<top|center|bottom|n%> <top|center|bottom|n%>" — default "top bottom" (the element enters). */
  start?: string;
  /** Default "bottom top" (the element has left). */
  end?: string;
  /** Share of the distance covered each 60 fps frame (default 1: follow the page exactly). */
  lerp?: number;
  onUpdate?: (value: number) => void;
}

export interface ScrollTrack {
  readonly value: number;
  readonly target: number;
  /** Raw progress now, from the element's box. */
  measure(): number;
  /** Measure and ease one frame (dt = 1 at 60 Hz). */
  update(dt?: number): void;
  /** Jump to a value (manual control). */
  set(value: number): void;
  destroy(): void;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function edgeOf(box: DOMRect, edge: string) {
  if (edge === 'top') return box.top;
  if (edge === 'bottom') return box.bottom;
  if (edge === 'center') return box.top + box.height / 2;
  if (edge.endsWith('%')) return box.top + (box.height * parseFloat(edge)) / 100;
  return box.top + (parseFloat(edge) || 0);
}

function lineOf(height: number, line: string) {
  if (line === 'top') return 0;
  if (line === 'bottom') return height;
  if (line === 'center') return height / 2;
  if (line.endsWith('%')) return (height * parseFloat(line)) / 100;
  return parseFloat(line) || 0;
}

export function trackScroll(
  el: Element,
  { start = 'top bottom', end = 'bottom top', lerp = 1, onUpdate }: ScrollTrackOptions = {},
): ScrollTrack {
  const [startEdge = 'top', startLine = 'bottom'] = start.trim().split(/\s+/);
  const [endEdge = 'bottom', endLine = 'top'] = end.trim().split(/\s+/);
  let destroyed = false;

  const measure = () => {
    const box = el.getBoundingClientRect();
    const height = window.innerHeight;
    // Both grow as the page scrolls down; their difference is the distance travelled.
    const fromStart = lineOf(height, startLine) - edgeOf(box, startEdge);
    const fromEnd = lineOf(height, endLine) - edgeOf(box, endEdge);
    const distance = fromStart - fromEnd;
    if (distance <= 0) return fromStart >= 0 ? 1 : 0;
    return clamp01(fromStart / distance);
  };

  let target = measure();
  let value = target;
  onUpdate?.(value);

  const update = (dt = 1) => {
    if (destroyed) return;
    target = measure();
    const step = lerp >= 1 ? 1 : 1 - Math.pow(1 - Math.max(lerp, 0), dt);
    value += (target - value) * step;
    if (Math.abs(target - value) < 1e-4) value = target;
    onUpdate?.(value);
  };
  const stop = whileVisible(el, update, '200px');

  return {
    get value() {
      return value;
    },
    get target() {
      return target;
    },
    measure,
    update,
    set(next: number) {
      if (destroyed) return;
      value = target = clamp01(next);
      onUpdate?.(value);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
    },
  };
}
