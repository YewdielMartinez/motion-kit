import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { confetti } from '../../motion/confetti';
import { blurIn } from '../../motion/micro';

/*
 * Scratch card: real HTML content (a coupon) under a metallic cover drawn on a
 * canvas with a sheen and "Rasca aquí". The pointer scratches it with a round
 * brush; progress is measured by sampling the cover. Past the threshold the
 * rest dissolves with a blur, the content pops in and confetti flies. While
 * covered the content is inert; a "Revelar" button is the way in for the
 * keyboard and screen readers, and the reveal is announced. Without a 2D
 * canvas the cover is plain CSS and the button reveals it.
 */

export interface ScratchCardOptions {
  /** Share of the cover to scratch before it reveals itself (default .5). */
  threshold?: number;
  /** Brush radius in px (default 22). */
  brush?: number;
  coverLabel?: string;
  revealLabel?: string;
  revealedLabel?: string;
  /** Confetti on reveal (default true). */
  celebrate?: boolean;
  onProgress?: (progress: number) => void;
  onReveal?: () => void;
}

export interface ScratchCardInstance extends Instance {
  reveal(): void;
  reset(): void;
  readonly revealed: boolean;
  readonly progress: number;
}

export function createScratchCard(root: HTMLElement | null, options: ScratchCardOptions = {}): ScratchCardInstance {
  if (!root) return inert({ reveal() {}, reset() {}, revealed: false, progress: 0 });
  registerMotion();
  const scope = createScope();
  const threshold = Number.isFinite(options.threshold) ? Math.min(0.95, Math.max(0.05, options.threshold!)) : 0.5;
  const brush = Number.isFinite(options.brush) && options.brush! > 2 ? options.brush! : 22;
  const coverText = options.coverLabel ?? 'Rasca aquí';

  let content = root.querySelector<HTMLElement>('[data-mk-scratch-content]');
  const made: Element[] = [];
  scope.add(() => made.forEach((element) => element.remove()));
  if (!content) {
    content = document.createElement('div');
    content.dataset.mkScratchContent = '';
    content.append(...root.childNodes);
    root.append(content);
    scope.add(() => {
      root.append(...content!.childNodes);
      content!.remove();
    });
  }
  const cover = document.createElement('div');
  cover.dataset.mkScratchCover = '';
  cover.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true } as CanvasRenderingContext2DSettings);
  if (context) cover.append(canvas);
  else {
    cover.dataset.mkScratchFallback = '';
    cover.textContent = coverText;
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.mkScratchReveal = '';
  button.textContent = options.revealLabel ?? 'Revelar';
  const live = document.createElement('span');
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');
  root.append(cover, button, live);
  made.push(cover, button, live);
  scope.attr(root, 'data-mk-ready', '');

  let revealed = false;
  let progress = 0;
  let size = { width: 0, height: 0, ratio: 1 };
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  let party: ReturnType<typeof confetti> | null = null;
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    party?.stop();
  });

  const cover_ = (covered: boolean) => {
    content!.inert = covered;
    if (covered) content!.setAttribute('aria-hidden', 'true');
    else content!.removeAttribute('aria-hidden');
  };
  scope.add(() => cover_(false));

  /** Paint the metallic cover with its sheen and label. */
  const paint = () => {
    if (!context) return;
    const box = root.getBoundingClientRect();
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    size = { width: Math.max(1, Math.round(box.width)), height: Math.max(1, Math.round(box.height)), ratio };
    canvas.width = size.width * ratio;
    canvas.height = size.height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.globalCompositeOperation = 'source-over';
    const base = context.createLinearGradient(0, 0, size.width, size.height);
    base.addColorStop(0, '#c9ccd2');
    base.addColorStop(0.45, '#eef0f3');
    base.addColorStop(0.55, '#d7dadf');
    base.addColorStop(1, '#a9adb5');
    context.fillStyle = base;
    context.fillRect(0, 0, size.width, size.height);
    // Fine grain, like foil.
    for (let i = 0; i < (size.width * size.height) / 60; i++) {
      context.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.06)';
      context.fillRect(Math.random() * size.width, Math.random() * size.height, 1, 1);
    }
    context.fillStyle = 'rgba(40, 42, 48, 0.75)';
    // The cover speaks in the page's typeface.
    const family = getComputedStyle(root).fontFamily || 'system-ui, sans-serif';
    context.font = `600 ${Math.max(14, Math.min(22, size.width / 14))}px ${family}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(coverText, size.width / 2, size.height / 2);
  };

  const measure = () => {
    if (!context || !size.width) return progress;
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const step = 8 * size.ratio;
    let clear = 0;
    let total = 0;
    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        total += 1;
        if (data[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3]! < 64) clear += 1;
      }
    }
    return total ? clear / total : 0;
  };

  const reveal = () => {
    if (scope.disposed || revealed) return;
    revealed = true;
    progress = 1;
    scope.attr(root, 'data-mk-revealed', '');
    cover_(false);
    button.hidden = true;
    live.textContent = options.revealedLabel ?? 'Premio revelado';
    const done = () => {
      cover.hidden = true;
    };
    if (reduced()) done();
    else {
      keep(gsap.to(cover, { opacity: 0, filter: 'blur(12px)', scale: 1.04, duration: 0.5, ease: 'power2.out', onComplete: done }));
      keep(blurIn(content, { from: 'pop', delay: 0.1 }));
      if (options.celebrate !== false) party = confetti(root, { count: 60 });
    }
    options.onReveal?.();
    root.dispatchEvent(new CustomEvent('mk:reveal', { bubbles: true }));
  };

  const reset = () => {
    if (scope.disposed) return;
    revealed = false;
    progress = 0;
    scope.attr(root, 'data-mk-revealed', null);
    gsap.killTweensOf(cover);
    gsap.set(cover, { clearProps: 'all' });
    cover.hidden = false;
    button.hidden = false;
    cover_(true);
    live.textContent = '';
    paint();
  };

  let drawing = false;
  let last: { x: number; y: number } | null = null;
  let moves = 0;
  const scratch = (event: PointerEvent) => {
    if (!context || revealed) return;
    const box = canvas.getBoundingClientRect();
    const point = { x: event.clientX - box.left, y: event.clientY - box.top };
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = brush * 2;
    context.beginPath();
    context.moveTo(last?.x ?? point.x, last?.y ?? point.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    last = point;
    // Sampling every move would be wasteful: every fifth is enough.
    if (++moves % 5) return;
    progress = measure();
    options.onProgress?.(progress);
    root.dispatchEvent(new CustomEvent('mk:progress', { bubbles: true, detail: { progress } }));
    if (progress >= threshold) reveal();
  };
  scope.on(canvas, 'pointerdown', (event) => {
    const pointer = event as PointerEvent;
    drawing = true;
    last = null;
    canvas.setPointerCapture?.(pointer.pointerId);
    scratch(pointer);
  });
  scope.on(canvas, 'pointermove', (event) => {
    if (drawing) scratch(event as PointerEvent);
  });
  const stop = () => {
    drawing = false;
    last = null;
  };
  scope.on(canvas, 'pointerup', stop);
  scope.on(canvas, 'pointercancel', stop);
  scope.on(button, 'click', reveal);
  if (typeof ResizeObserver === 'function' && context) {
    let width = 0;
    scope.observe(
      new ResizeObserver(() => {
        const next = Math.round(root.getBoundingClientRect().width);
        if (next === width || revealed) return;
        width = next;
        paint();
      }),
    ).observe(root);
  }
  cover_(true);
  paint();
  // A web font that arrives late repaints the untouched cover.
  let alive = true;
  scope.add(() => (alive = false));
  document.fonts?.ready.then(() => {
    if (alive && !revealed && progress === 0) paint();
  });

  return {
    reveal,
    reset,
    get revealed() {
      return revealed;
    },
    get progress() {
      return progress;
    },
    destroy: () => scope.dispose(),
  };
}
