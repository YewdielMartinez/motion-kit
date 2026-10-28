import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { burst, rollDigits } from '../../motion/micro';

/*
 * Progress: a bar or a ring (Melon Mind's MetricsRing: radius (size - stroke) / 2,
 * dasharray from the ratio, starting at 12 o'clock). The root is the progressbar;
 * the drawing is one decorative [data-mk-progress-visual] child. ARIA follows a
 * new value at once; the drawing glides to it with GSAP (Melonmind's playful
 * swing, .38,.49,0,1.5): going up, a light runs at the head and the figure rolls
 * up; going down, the figure rolls down. Reaching the maximum fires a small burst.
 * null is indeterminate. Nothing is live: assistive tech reads the value on arrival.
 */

export type ProgressVariant = 'linear' | 'ring';

export interface ProgressOptions {
  /** Current value; null is indeterminate. Default: min. */
  value?: number | null;
  min?: number;
  max?: number;
  label?: string;
  variant?: ProgressVariant;
  /** Write the percentage beside the bar (inside the ring). */
  showValue?: boolean;
  /** Text for the value (also aria-valuetext). Default: rounded percentage. */
  formatValue?: (value: number, ratio: number) => string;
  /** Glide duration in seconds (default .7). */
  duration?: number;
}

export interface ProgressInstance extends Instance {
  setValue(value: number | null): void;
  readonly value: number | null;
}

const SVG = 'http://www.w3.org/2000/svg';
const RING_SIZE = 48;
const RING_STROKE = 5;
const RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

export function createProgress(root: HTMLElement | null, options: ProgressOptions = {}): ProgressInstance {
  if (!root) return inert({ setValue() {}, value: null });
  registerMotion();
  const scope = createScope();
  const min = finite(options.min) ? options.min : 0;
  const max = finite(options.max) && options.max > min ? options.max : Math.max(min + 1, 100);
  const variant: ProgressVariant = options.variant === 'ring' ? 'ring' : 'linear';
  const duration = finite(options.duration) ? Math.max(0, options.duration) : 0.7;
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  let value: number | null = options.value === null ? null : clamp(finite(options.value) ? options.value : min);

  const visual = document.createElement('span');
  visual.dataset.mkProgressVisual = '';
  visual.setAttribute('aria-hidden', 'true');
  let arc: SVGCircleElement | null = null;
  let head: HTMLElement | null = null;
  let ring: SVGSVGElement | null = null;
  if (variant === 'ring') {
    ring = document.createElementNS(SVG, 'svg');
    ring.setAttribute('viewBox', `0 0 ${RING_SIZE} ${RING_SIZE}`);
    ring.dataset.mkPart = 'ring';
    const circle = (part: string) => {
      const element = document.createElementNS(SVG, 'circle');
      element.setAttribute('cx', String(RING_SIZE / 2));
      element.setAttribute('cy', String(RING_SIZE / 2));
      element.setAttribute('r', String(RADIUS));
      element.setAttribute('fill', 'none');
      element.setAttribute('stroke-width', String(RING_STROKE));
      element.dataset.mkPart = part;
      ring!.append(element);
      return element;
    };
    circle('track');
    arc = circle('arc');
    arc.setAttribute('stroke-linecap', 'round');
    visual.append(ring);
  } else {
    const track = document.createElement('span');
    track.dataset.mkPart = 'track';
    const bar = document.createElement('span');
    bar.dataset.mkPart = 'bar';
    head = document.createElement('span');
    head.dataset.mkPart = 'head';
    track.append(bar, head);
    visual.append(track);
  }
  const text = options.showValue ? document.createElement('span') : null;
  if (text) {
    text.dataset.mkPart = 'value';
    visual.append(text);
  }
  root.append(visual);

  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'role', 'progressbar');
  scope.attr(root, 'aria-valuemin', String(min));
  scope.attr(root, 'aria-valuemax', String(max));
  if (options.label) scope.attr(root, 'aria-label', options.label);
  scope.attr(root, 'data-mk-variant', variant);
  scope.attr(root, 'data-mk-ready', '');

  const ratioOf = (n: number | null) => (n === null ? 0 : (n - min) / (max - min));
  const labelOf = (n: number | null) => (n === null ? '' : options.formatValue ? options.formatValue(n, ratioOf(n)) : `${Math.round(ratioOf(n) * 100)} %`);
  /** What is drawn now (it trails `value` while gliding). */
  const shown = { ratio: ratioOf(value) };
  const draw = () => {
    const ratio = Math.min(1, Math.max(0, shown.ratio));
    root.style.setProperty('--mk-progress', ratio.toFixed(4));
    if (arc) {
      const length = value === null ? CIRCUMFERENCE * 0.25 : CIRCUMFERENCE * ratio;
      arc.setAttribute('stroke-dasharray', `${length.toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`);
    }
  };
  let glide: gsap.core.Tween | null = null;
  const motion: gsap.core.Animation[] = [];
  scope.add(() => {
    glide?.kill();
    for (const animation of motion.splice(0)) animation.progress(1).kill();
    visual.remove();
  });

  const render = (previous: number | null, animate: boolean) => {
    const label = labelOf(value);
    scope.attr(root, 'aria-valuenow', value === null ? null : String(value));
    scope.attr(root, 'aria-valuetext', value !== null && options.formatValue ? label : null);
    scope.attr(root, 'data-mk-indeterminate', value === null ? '' : null);
    scope.attr(root, 'data-mk-complete', value !== null && value >= max ? '' : null);
    const target = ratioOf(value);
    const direction: 1 | -1 = previous === null || value === null || value >= previous ? 1 : -1;
    glide?.kill();
    if (!animate || reduced() || value === null || previous === null || duration === 0) {
      shown.ratio = target;
      draw();
      if (text) text.textContent = label;
      return;
    }
    glide = gsap.to(shown, { ratio: target, duration, ease: EASE.swatch, onUpdate: draw });
    if (text) {
      const roll = rollDigits(text, label, direction);
      if (roll) motion.push(roll);
    }
    // Going up: a light runs at the head of the bar; the ring breathes.
    if (direction > 0 && head) motion.push(gsap.fromTo(head, { opacity: 1, scale: 0.4 }, { opacity: 0, scale: 1.6, duration: 0.6, ease: 'power2.out' }));
    if (ring) motion.push(gsap.fromTo(ring, { scale: direction > 0 ? 1.06 : 0.95 }, { scale: 1, duration: 0.5, ease: EASE.click, clearProps: 'scale,transform' }));
    if (value >= max && previous < max) {
      const done = burst(variant === 'ring' ? visual : (text ?? visual), { count: 6, distance: 22, ring: variant === 'ring' });
      if (done) motion.push(done);
    }
    if (motion.length > 12) motion.splice(0, motion.length - 12);
  };
  render(null, false);

  return {
    setValue(next) {
      if (scope.disposed) return;
      const previous = value;
      if (next === null) value = null;
      else if (finite(next)) value = clamp(next);
      else return;
      render(previous, true);
    },
    get value() {
      return value;
    },
    destroy: () => scope.dispose(),
  };
}
