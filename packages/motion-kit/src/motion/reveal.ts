import { gsap, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { pointer } from '../core/pointer';
import { TIMING } from '../core/timing';

/*
 * Stepbro's reveal (PrettyCalendarMenu, Nav, SupportModal): a veil in the
 * surface's own colour covers it and a round opening grows from the origin,
 * uncovering the content like a wave; then the veil fades. Overshoot 2 lets the
 * opening pass the far corner halfway through, so the end is soft.
 */

export type RevealSpeed = keyof typeof TIMING.reveal;

export interface RevealOptions {
  /** Element (its centre) or viewport point. Default: the last pointer position, else the centre. */
  origin?: Element | { x: number; y: number } | null;
  speed?: RevealSpeed;
  delay?: number;
  overshoot?: number;
  /** Veil colour. Default: the first opaque background up the tree, else var(--mk-bg). */
  fill?: string;
}

export interface RevealHandle {
  timeline: gsap.core.Timeline;
  finished: Promise<void>;
  /** Stop now and remove the veil. */
  cancel(): void;
}

const TRANSPARENT = /^(transparent|rgba\(0, 0, 0, 0\))$/;

function backgroundOf(el: Element): string {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (color && !TRANSPARENT.test(color)) return color;
  }
  return 'var(--mk-bg, #fff)';
}

export function revealFrom(target: HTMLElement, options: RevealOptions = {}): RevealHandle | null {
  if (reduced() || !target.isConnected) return null;
  registerMotion();
  const { speed = 'normal', delay = 0, overshoot = 2 } = options;
  const style = getComputedStyle(target);
  const fill = options.fill ?? backgroundOf(target);
  const position = target.style.position;
  if (style.position === 'static') target.style.position = 'relative';

  const box = target.getBoundingClientRect();
  const width = target.clientWidth;
  const height = target.clientHeight;
  let point: { x: number; y: number } | null = null;
  const origin = options.origin;
  if (origin instanceof Element) {
    if (origin.isConnected) {
      const rect = origin.getBoundingClientRect();
      point = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  } else if (origin) point = origin;
  else if (origin === undefined && pointer.active) point = { x: pointer.x, y: pointer.y };
  const x = point ? point.x - box.left - target.clientLeft : width / 2;
  const y = point ? point.y - box.top - target.clientTop : height / 2;
  const radius =
    Math.max(Math.hypot(x, y), Math.hypot(width - x, y), Math.hypot(x, height - y), Math.hypot(width - x, height - y)) * overshoot;

  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  veil.dataset.mkVeil = '';
  Object.assign(veil.style, {
    position: 'absolute',
    top: `${target.scrollTop}px`,
    left: `${target.scrollLeft}px`,
    width: `${width}px`,
    height: `${height}px`,
    borderRadius: style.borderRadius,
    pointerEvents: 'none',
    zIndex: '1000',
  });
  const progress = { value: 0 };
  const paint = () => {
    veil.style.background = `radial-gradient(${radius}px at ${x}px ${y}px, transparent 0%, ${fill} ${progress.value}%)`;
  };
  paint();
  target.append(veil);

  let done = false;
  let resolve!: () => void;
  const finished = new Promise<void>((r) => (resolve = r));
  const cleanup = () => {
    if (done) return;
    done = true;
    veil.remove();
    target.style.position = position;
    resolve();
  };
  const [duration, fade] = TIMING.reveal[speed];
  const timeline = gsap
    .timeline({ delay, onComplete: cleanup, onInterrupt: cleanup })
    .to(progress, { value: 100, duration, ease: 'power2.out', onUpdate: paint }, 0)
    .to(veil, { opacity: 0, duration: fade, ease: 'power1.out' }, Math.max(0, duration * Math.min(1, 1 / overshoot) - 0.1));

  return {
    timeline,
    finished,
    cancel() {
      timeline.kill();
      cleanup();
    },
  };
}
