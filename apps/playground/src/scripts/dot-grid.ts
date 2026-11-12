/*
 * Mouse-reactive dot grid behind the landing's hero (canvas 2D).
 *
 * Same look as before (ambient shimmer, pointer push, click waves), at a
 * fraction of the cost:
 * - Runs only while the canvas is on screen and the tab is visible.
 * - Full frame rate only while something moves (pointer, waves, springs);
 *   once settled, the slow ambient shimmer is redrawn at ~20 fps (its alpha
 *   changes by < 1/255 per 60 Hz frame, so the extra frames were invisible).
 * - The shimmer advances with elapsed time (60 Hz steps), so its speed is the
 *   same on 60/120/144 Hz screens.
 * - No string per dot per frame: the fill colours come from a 256-level table
 *   (the canvas stores 8-bit alpha anyway). One merged path per level was
 *   measured slower to rasterize (~60 fps cap), so each dot keeps its own fill.
 * - pointermove only stores coordinates; the canvas box is read once in the
 *   frame, not in every event.
 */

export interface DotGridOptions {
  /** True when the dots should be dark (light theme). */
  isLight: () => boolean;
  /** Reduced motion: one static frame, redrawn on resize/theme only. */
  reduced?: boolean;
}

export interface DotGridInstance {
  /** Re-read the colour (theme changed). */
  refreshColor(): void;
  destroy(): void;
}

const SPACING = 26;
const BASE_RADIUS = 1.15;
const HOVER_RADIUS = 165;
const FRAME_MS = 1000 / 60;
/** Redraw interval for the ambient shimmer once nothing else moves. */
export const IDLE_FRAME_MS = 50;
/** Below this speed (px per frame) a dot counts as settled. */
const REST_SPEED = 0.01;

interface Dot {
  hx: number;
  hy: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
}

interface Wave {
  x: number;
  y: number;
  r: number;
  strength: number;
}

export function createDotGrid(canvas: HTMLCanvasElement, options: DotGridOptions): DotGridInstance {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { refreshColor() {}, destroy() {} };
  const reduced = !!options.reduced;
  const abort = new AbortController();
  const passive = { passive: true, signal: abort.signal } as const;

  let width = 0;
  let height = 0;
  let dots: Dot[] = [];
  let waves: Wave[] = [];
  let dotRgb = '255, 255, 255';
  let time = 0;
  let frame = 0;
  let last = 0;
  let onScreen = true;
  let settled = false;
  let destroyed = false;

  const pointer = { x: -9999, y: -9999, active: false };
  // Raw client coordinates waiting for the next frame.
  let pendingMove: { x: number; y: number } | null = null;
  const pendingWaves: Array<{ x: number; y: number }> = [];

  // Alpha level (0..255) -> fill colour, rebuilt when the theme changes.
  let styles: string[] = [];

  const refreshColor = () => {
    const rgb = options.isLight() ? '0, 0, 0' : '255, 255, 255';
    if (rgb === dotRgb && styles.length) return;
    dotRgb = rgb;
    styles = Array.from({ length: 256 }, (_, level) => `rgba(${rgb}, ${(level / 255).toFixed(3)})`);
  };

  const buildGrid = () => {
    const rect = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    height = Math.max(480, Math.floor(rect?.height || window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = Math.ceil(width / SPACING) + 1;
    const rows = Math.ceil(height / SPACING) + 1;
    const offsetX = (width - (cols - 1) * SPACING) / 2;
    const offsetY = (height - (rows - 1) * SPACING) / 2;
    dots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dots.push({ hx: offsetX + c * SPACING, hy: offsetY + r * SPACING, ox: 0, oy: 0, vx: 0, vy: 0 });
      }
    }
  };

  /** Apply pointer events received since the last frame (one box read). */
  const consumeInput = () => {
    if (!pendingMove && !pendingWaves.length) return;
    const rect = canvas.getBoundingClientRect();
    if (pendingMove) {
      pointer.x = pendingMove.x - rect.left;
      pointer.y = pendingMove.y - rect.top;
      pointer.active = pointer.x >= -60 && pointer.x <= width + 60 && pointer.y >= -60 && pointer.y <= height + 60;
      pendingMove = null;
    }
    for (const hit of pendingWaves) {
      const x = hit.x - rect.left;
      const y = hit.y - rect.top;
      if (y >= 0 && y <= height) waves.push({ x, y, r: 8, strength: 1 });
    }
    pendingWaves.length = 0;
  };

  /** Draw one frame; `steps` = elapsed time in 60 Hz frames. Returns true when everything rests. */
  const draw = (steps: number) => {
    time += 0.018 * steps;
    ctx.clearRect(0, 0, width, height);

    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]!;
      w.r += 9.5;
      w.strength *= 0.965;
      if (w.strength < 0.03 || w.r > Math.max(width, height) * 1.1) waves.splice(i, 1);
    }

    const r2 = HOVER_RADIUS * HOVER_RADIUS;
    let resting = waves.length === 0;

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i]!;
      let targetOx = 0;
      let targetOy = 0;
      let boost = 0;

      if (!reduced && pointer.active) {
        const dx = d.hx - pointer.x;
        const dy = d.hy - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < r2 && distSq > 0.001) {
          const dist = Math.sqrt(distSq);
          const t = 1 - dist / HOVER_RADIUS;
          const easeT = t * t * (3 - 2 * t);
          const push = easeT * 13.5;
          targetOx += (dx / dist) * push;
          targetOy += (dy / dist) * push;
          boost = Math.max(boost, easeT);
        }
      }

      if (!reduced && waves.length) {
        for (let wIdx = 0; wIdx < waves.length; wIdx++) {
          const w = waves[wIdx]!;
          const dx = d.hx - w.x;
          const dy = d.hy - w.y;
          const dist = Math.hypot(dx, dy) || 1;
          const band = Math.abs(dist - w.r);
          if (band < 56) {
            const k = (1 - band / 56) * w.strength;
            targetOx += (dx / dist) * k * 10;
            targetOy += (dy / dist) * k * 10;
            boost = Math.max(boost, k * 0.9);
          }
        }
      }

      d.vx = (d.vx + (targetOx - d.ox) * 0.16) * 0.76;
      d.vy = (d.vy + (targetOy - d.oy) * 0.16) * 0.76;
      d.ox += d.vx;
      d.oy += d.vy;
      if (resting && (Math.abs(d.vx) > REST_SPEED || Math.abs(d.vy) > REST_SPEED)) resting = false;

      const ambient = reduced ? 0 : (Math.sin(d.hx * 0.012 + d.hy * 0.01 + time) + 1) * 0.035;
      const alpha = Math.min(0.92, 0.14 + ambient + boost * 0.72);
      const radius = BASE_RADIUS + boost * 1.65;

      ctx.beginPath();
      ctx.arc(d.hx + d.ox, d.hy + d.oy, radius, 0, Math.PI * 2);
      ctx.fillStyle = styles[Math.round(alpha * 255)]!;
      ctx.fill();
    }
    return resting;
  };

  const running = () => !destroyed && !reduced && onScreen && document.visibilityState !== 'hidden';

  // Settled: no rAF between shimmer frames, only a timer (no main-thread frames).
  let idleTimer: ReturnType<typeof setTimeout> | 0 = 0;

  const tick = (now: number) => {
    frame = 0;
    if (!running()) return;
    const elapsed = last ? now - last : FRAME_MS;
    consumeInput();
    last = now;
    settled = draw(Math.min(elapsed / FRAME_MS, 4));
    if (settled) {
      idleTimer = setTimeout(() => {
        idleTimer = 0;
        if (running() && !frame) frame = requestAnimationFrame(tick);
      }, IDLE_FRAME_MS - FRAME_MS);
    } else frame = requestAnimationFrame(tick);
  };

  /** Back to full rate (input) or restart after a pause (`fresh`: forget the last frame time). */
  const wake = (fresh = false) => {
    if (!running()) return;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = 0;
    }
    if (fresh) last = 0;
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const sleep = () => {
    if (frame) cancelAnimationFrame(frame);
    if (idleTimer) clearTimeout(idleTimer);
    frame = 0;
    idleTimer = 0;
  };

  const renderStatic = () => {
    consumeInput();
    draw(0);
  };

  refreshColor();
  buildGrid();
  if (reduced) renderStatic();
  else {
    draw(1);
    wake(true);
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      pendingMove = { x: event.clientX, y: event.clientY };
      settled = false;
      wake();
    },
    passive,
  );
  window.addEventListener(
    'pointerleave',
    () => {
      pendingMove = null;
      pointer.active = false;
      settled = false;
    },
    passive,
  );
  window.addEventListener(
    'pointerdown',
    (event) => {
      if (reduced) return;
      pendingWaves.push({ x: event.clientX, y: event.clientY });
      settled = false;
      wake();
    },
    passive,
  );

  let resizeFrame = 0;
  window.addEventListener(
    'resize',
    () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (destroyed) return;
        buildGrid();
        if (reduced || !running()) renderStatic();
        settled = false;
      });
    },
    passive,
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') sleep();
      else wake(true);
    },
    { signal: abort.signal },
  );

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      onScreen = entry.isIntersecting;
      if (onScreen) wake(true);
      else sleep();
    });
    observer.observe(canvas);
  }

  return {
    refreshColor() {
      refreshColor();
      if (reduced || !running()) renderStatic();
      else settled = false;
    },
    destroy() {
      destroyed = true;
      abort.abort();
      observer?.disconnect();
      sleep();
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
    },
  };
}
