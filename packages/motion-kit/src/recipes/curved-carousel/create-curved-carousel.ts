import { registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { whileVisible } from '../../core/loop';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { shows, thresholds } from '../../core/visible';
import { wrap } from '../../core/math';
import { FRICTION, slideX, snapOffset } from './carousel-math';

/*
 * spencergabor.com carousel: offset with friction .85, drag follows the pointer,
 * release multiplies the velocity and snaps to the slide nearest the projected
 * rest. Slides loop by wrapping their x; CSS turns the distance from the centre
 * (`--mk-t`) into the arc (see curved-carousel.css).
 */

export interface CurvedCarouselOptions {
  /** Slides inside the root. */
  slideSelector?: string;
  /** Per-frame velocity decay (0–1). */
  friction?: number;
  /** Multiplier applied to the release velocity before snapping. */
  throwBoost?: number;
  /** Horizontal wheel / trackpad factor. */
  wheel?: number;
  /** Movement below this many px counts as a tap (click), not a drag. */
  tapDistance?: number;
  startIndex?: number;
  /** Tap/click or Enter on a slide. */
  onSelect?: (index: number, slide: HTMLElement) => void;
}

export interface CurvedCarouselInstance extends Instance {
  next(): void;
  prev(): void;
  goTo(index: number): void;
  /** Index of the slide closest to the centre. */
  readonly index: number;
}

export function createCurvedCarousel(root: HTMLElement | null, options: CurvedCarouselOptions = {}): CurvedCarouselInstance {
  const o = {
    slideSelector: '[data-mk-slide]',
    friction: FRICTION,
    throwBoost: 2,
    wheel: 0.2,
    tapDistance: 6,
    startIndex: 0,
    ...options,
  };
  o.friction = Math.min(0.99, Math.max(0.5, o.friction));
  const slides = root ? [...root.querySelectorAll<HTMLElement>(o.slideSelector)] : [];
  const count = slides.length;
  if (!root || !count) {
    warnOnce(`curved-carousel: no "${o.slideSelector}" inside the root`);
    return inert({ next() {}, prev() {}, goTo() {}, index: 0 });
  }

  registerMotion();
  const scope = createScope();
  root.dataset.mkCarousel = '';
  slides.forEach((slide, k) => slide.style.setProperty('--mk-k', String(k)));
  scope.add(() => {
    delete root.dataset.mkCarousel;
    delete root.dataset.mkReady;
    delete root.dataset.mkInview;
    slides.forEach((slide) => ['--mk-k', '--mk-x', '--mk-t'].forEach((name) => slide.style.removeProperty(name)));
  });

  let rootW = 0;
  let slideW = 0;
  let step = 1;
  let length = count;
  let center = 0;
  let offset = 0;
  let v = 0;
  let target: number | null = null;
  let measured = false;

  let down = false;
  let dragDelta = 0;
  let lastX = 0;
  let travelled = 0;
  let suppressClick = false;
  let wheelTimer: ReturnType<typeof setTimeout> | undefined;
  scope.add(() => clearTimeout(wheelTimer));

  const render = () => {
    for (let k = 0; k < count; k++) {
      const x = slideX(k, offset, step, length);
      const style = slides[k]!.style;
      style.setProperty('--mk-x', x.toFixed(2));
      style.setProperty('--mk-t', (x + slideW / 2 - rootW / 2).toFixed(2));
    }
  };

  /** Offset that centres slide k, picking the loop copy nearest to the current offset. */
  const centred = (k: number) => {
    const base = k * step - center;
    return base + Math.round((offset - base) / length) * length;
  };

  const settleTo = (next: number) => {
    target = next;
    if (!reduced()) return;
    offset = next;
    target = null;
    v = 0;
    render();
  };

  const measure = () => {
    const previousCenter = center;
    rootW = root.clientWidth;
    slideW = slides[0]!.offsetWidth;
    const gap = parseFloat(getComputedStyle(root).columnGap) || 16;
    const index = measured ? (offset + previousCenter) / step : o.startIndex;
    step = slideW + gap || 1;
    length = count * step;
    center = (rootW - slideW) / 2;
    offset = index * step - center;
    if (target !== null) target = Math.round((target + previousCenter) / step) * step - center;
    measured = true;
    render();
  };

  const tick = (dt: number) => {
    if (down) {
      v = dragDelta;
      dragDelta = 0;
      offset -= v;
    } else if (target !== null) {
      // Geometric approach to the snap point: the same path as Spencer's computed velocity.
      const next = offset + (target - offset) * (1 - Math.pow(o.friction, dt));
      v = offset - next;
      offset = next;
      if (Math.abs(target - offset) < 0.1) {
        offset = target;
        target = null;
        v = 0;
      }
    } else if (Math.abs(v) > 0.01) {
      v *= Math.pow(o.friction, dt);
      offset -= v * dt;
    } else {
      return;
    }
    render();
  };

  // Drag (window listeners so the drag survives leaving the carousel)
  scope.on(root, 'pointerdown', (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    down = true;
    target = null;
    dragDelta = 0;
    travelled = 0;
    lastX = e.clientX;
  });
  scope.on(
    window,
    'pointermove',
    (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      dragDelta += dx;
      travelled += Math.abs(dx);
    },
    { passive: true },
  );
  const release = (cancelled: boolean) => {
    if (!down) return;
    down = false;
    suppressClick = travelled > o.tapDistance;
    const throwV = cancelled || reduced() ? 0 : v * o.throwBoost;
    settleTo(snapOffset(offset, throwV, step, center, o.friction));
  };
  scope.on(window, 'pointerup', () => release(false));
  scope.on(window, 'pointercancel', () => release(true));

  // A drag must not count as a click on the slide under the pointer.
  scope.on(
    root,
    'click',
    (e: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  scope.on(root, 'click', (e: MouseEvent) => {
    const slide = (e.target as Element).closest<HTMLElement>(o.slideSelector);
    if (slide && root.contains(slide)) o.onSelect?.(slides.indexOf(slide), slide);
  });

  // Horizontal wheel / trackpad
  scope.on(
    root,
    'wheel',
    (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target = null;
      if (reduced()) {
        offset += e.deltaX;
        render();
      } else {
        v -= e.deltaX * o.wheel;
      }
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => settleTo(snapOffset(offset, v, step, center, o.friction)), 150);
    },
    { passive: false },
  );

  // Keyboard: arrows step one slide; focusing a slide centres it.
  const stepBy = (dir: 1 | -1) => settleTo(snapOffset(target ?? offset, 0, step, center, o.friction, dir));
  scope.on(root, 'keydown', (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    stepBy(e.key === 'ArrowLeft' ? -1 : 1);
  });
  scope.on(root, 'focusin', (e: FocusEvent) => {
    const slide = (e.target as Element).closest<HTMLElement>(o.slideSelector);
    if (!slide || down) return;
    settleTo(centred(slides.indexOf(slide)));
  });

  scope.observe(new ResizeObserver(measure)).observe(root);
  scope
    .observe(
      new IntersectionObserver(
        ([entry]) => {
          if (entry && shows(entry, 0.2)) root.dataset.mkInview = '';
        },
        { threshold: thresholds(0.2) },
      ),
    )
    .observe(root);
  scope.add(whileVisible(root, tick));
  measure();
  root.dataset.mkReady = '';

  return {
    destroy: () => scope.dispose(),
    next: () => stepBy(1),
    prev: () => stepBy(-1),
    goTo: (index: number) => settleTo(centred(wrap(Math.round(index), count))),
    get index() {
      return wrap(Math.round(((target ?? offset) + center) / step), count);
    },
  };
}
