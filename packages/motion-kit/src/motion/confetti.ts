import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';

/*
 * Dousan's success confetti: 45 paper pieces burst from a point (2–8 px a
 * frame, a little upward), fall with gravity .15, slow by .98 a frame, spin and
 * fade (.015–.03 a frame). Physics per 60 fps frame, scaled by the real frame
 * time. The canvas is decorative and removes itself when the last piece fades.
 */

export interface ConfettiOptions {
  count?: number;
  /** Default: the theme's primary, tertiary, secondary and containers. */
  colors?: string[];
  /** Draw inside this (positioned) element instead of over the whole window. */
  container?: HTMLElement | null;
}

export interface ConfettiHandle {
  stop(): void;
  finished: Promise<void>;
}

const FALLBACK = ['#3DDC84', '#A3E8C1', '#E8D0A3', '#1A73E8', '#8AB4F8'];
const ROLES = ['primary', 'tertiary', 'secondary', 'primary-container', 'tertiary-container'];
const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

function themeColors(from: Element) {
  const style = getComputedStyle(from);
  const colors = ROLES.map((role) => style.getPropertyValue(`--md-sys-color-${role}`).trim()).filter(Boolean);
  return colors.length ? colors : FALLBACK;
}

export function confetti(origin?: Element | { x: number; y: number } | null, options: ConfettiOptions = {}): ConfettiHandle {
  const idle: ConfettiHandle = { stop() {}, finished: Promise.resolve() };
  if (typeof document === 'undefined' || reduced()) return idle;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return idle;
  const config = TIMING.confetti;
  const container = options.container ?? null;
  const box = container ? container.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(box.width * ratio));
  canvas.height = Math.max(1, Math.round(box.height * ratio));
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.mkConfetti = '';
  Object.assign(canvas.style, {
    position: container ? 'absolute' : 'fixed',
    inset: '0',
    width: container ? '100%' : '100vw',
    height: container ? '100%' : '100vh',
    zIndex: '2147483647',
    pointerEvents: 'none',
  });
  context.scale(ratio, ratio);

  let x = box.width / 2;
  let y = box.height / 2;
  if (origin instanceof Element) {
    const rect = origin.getBoundingClientRect();
    x = rect.left + rect.width / 2 - box.left;
    y = rect.top + rect.height / 2 - box.top;
  } else if (origin) {
    x = origin.x - box.left;
    y = origin.y - box.top;
  }
  const colors = options.colors?.length
    ? options.colors
    : themeColors(origin instanceof Element ? origin : (container ?? document.documentElement));
  const pieces = Array.from({ length: options.count ?? config.count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = between(config.speed);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - config.lift,
      radius: between(config.radius),
      color: colors[Math.floor(Math.random() * colors.length)]!,
      alpha: 1,
      decay: between(config.decay),
      rotation: Math.random() * 360,
      spin: (Math.random() * 2 - 1) * config.spin,
    };
  });

  let frame = 0;
  let last = 0;
  let stopped = false;
  let resolve!: () => void;
  const finished = new Promise<void>((done) => (resolve = done));
  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    canvas.remove();
    resolve();
  };
  const draw = (now: number) => {
    const f = last ? Math.min((now - last) / (1000 / 60), 3) : 1;
    last = now;
    context.clearRect(0, 0, box.width, box.height);
    let alive = false;
    const drag = Math.pow(config.drag, f);
    for (const piece of pieces) {
      if (piece.alpha <= 0) continue;
      alive = true;
      piece.x += piece.vx * f;
      piece.y += piece.vy * f;
      piece.vy += config.gravity * f;
      piece.vx *= drag;
      piece.vy *= drag;
      piece.alpha -= piece.decay * f;
      piece.rotation += piece.spin * f;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate((piece.rotation * Math.PI) / 180);
      context.globalAlpha = Math.max(0, piece.alpha);
      context.fillStyle = piece.color;
      context.fillRect(-piece.radius, -piece.radius / 2, piece.radius * 2, piece.radius);
      context.restore();
    }
    if (alive && !stopped) frame = requestAnimationFrame(draw);
    else stop();
  };
  (container ?? document.body).append(canvas);
  frame = requestAnimationFrame(draw);
  return { stop, finished };
}
