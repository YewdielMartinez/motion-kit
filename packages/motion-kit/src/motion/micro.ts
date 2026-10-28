import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';

/*
 * Melonmind microinteractions (sources/app/css/ui-elements/animations.css,
 * button.css, popover.css) on GSAP, shared by the components:
 * - press: buttonClickAnimation, scale .95 × .9 and back in 500 ms (click curve).
 * - blurIn: search-result-item-in (blur 16, y −20, 500 ms, 50 ms apart),
 *   animation-general-in-2 (pop: blur 32, scale .7, 300 ms) or general-in (soft).
 * - blurOut: item-out / -left / -bottom (blur 16, 500 ms).
 * - collapse: a removed row folds (height 0, blur 16, 250 ms).
 * - shake: the error shake (±4 px, 500 ms).
 * - ringPulse: animation-highlight-2 (inset ring 0 → 4 px → 0 in 1 s).
 * - burst: particles flying out of a control (like, rating, confirm).
 * - rollDigits: Melonmind's RollingNumber, changed characters roll in their direction.
 * Every helper returns its animation, or null under reduced motion (final state at once).
 */

type Targets = Element | Element[] | NodeListOf<Element> | null | undefined;

const list = (targets: Targets) => (!targets ? [] : targets instanceof Element ? [targets] : [...targets]);
const live = () => {
  registerMotion();
  return !reduced();
};

/** Press bounce (Melonmind buttonClickAnimation). */
export function press(el: Element | null | undefined) {
  if (!el || !live()) return null;
  gsap.killTweensOf(el, 'scaleX,scaleY');
  return gsap
    .timeline({
      onComplete: () => {
        gsap.set(el, { clearProps: 'scale,transform' });
      },
    })
    .to(el, { scaleX: 0.95, scaleY: 0.9, duration: 0.1, ease: 'power2.out' })
    .to(el, { scaleX: 1, scaleY: 1, duration: 0.5, ease: EASE.click });
}

export interface BlurInOptions {
  /** rise: list item (y −20, blur 16); pop: surface (scale .7, blur 32); soft: scale .96, blur 16. */
  from?: 'rise' | 'pop' | 'soft';
  stagger?: number;
  delay?: number;
  duration?: number;
}

export function blurIn(targets: Targets, { from = 'rise', stagger = 0.05, delay = 0, duration }: BlurInOptions = {}) {
  const items = list(targets);
  if (!items.length || !live()) return null;
  const start =
    from === 'pop' ? { opacity: 0, scale: 0.7, filter: 'blur(32px)' } : from === 'soft' ? { opacity: 0, scale: 0.96, filter: 'blur(16px)' } : { opacity: 0, y: -20, filter: 'blur(16px)' };
  return gsap.fromTo(items, start, {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    duration: duration ?? (from === 'pop' ? 0.3 : 0.5),
    ease: from === 'pop' ? EASE.pop : 'power2.out',
    stagger,
    delay,
    clearProps: 'opacity,transform,filter',
  });
}

export function blurOut(targets: Targets, { to = 'up', onComplete }: { to?: 'up' | 'left' | 'down'; onComplete?: () => void } = {}) {
  const items = list(targets);
  if (!items.length) return null;
  if (!live()) {
    onComplete?.();
    return null;
  }
  const end = to === 'left' ? { x: -64 } : to === 'down' ? { y: 24 } : { y: -20 };
  return gsap.to(items, { ...end, opacity: 0, filter: 'blur(16px)', duration: 0.5, ease: 'power2.out', onComplete });
}

/** Fold an element away (Melonmind today-appt-item-out). */
export function collapse(el: HTMLElement | null | undefined, { onComplete }: { onComplete?: () => void } = {}) {
  if (!el) return null;
  if (!live()) {
    onComplete?.();
    return null;
  }
  return gsap.to(el, {
    height: 0,
    paddingTop: 0,
    paddingBottom: 0,
    marginTop: 0,
    marginBottom: 0,
    opacity: 0,
    filter: 'blur(16px)',
    overflow: 'hidden',
    duration: 0.25,
    ease: 'power2.in',
    onComplete,
  });
}

/** The error shake. */
export function shake(el: Element | null | undefined, distance = 4) {
  if (!el || !live()) return null;
  gsap.killTweensOf(el, 'x');
  return gsap.to(el, {
    keyframes: { x: [0, -distance, distance, -distance, 0] },
    duration: 0.5,
    ease: EASE.shake,
    clearProps: 'x,transform',
  });
}

/** An inset ring that swells and fades (Melonmind animation-highlight-2). */
export function ringPulse(el: HTMLElement | null | undefined, color = 'var(--mk-accent-soft)') {
  if (!el || !live()) return null;
  const before = { color: el.style.outlineColor, style: el.style.outlineStyle, offset: el.style.outlineOffset };
  el.style.outlineColor = color;
  el.style.outlineStyle = 'solid';
  el.style.outlineOffset = '-4px';
  const restore = () => {
    el.style.outlineColor = before.color;
    el.style.outlineStyle = before.style;
    el.style.outlineOffset = before.offset;
    el.style.removeProperty('outline-width');
    if (el.getAttribute('style') === '') el.removeAttribute('style');
  };
  return gsap.fromTo(el, { outlineWidth: 0 }, { keyframes: { outlineWidth: [0, 4, 0] }, duration: 1, ease: 'power1.inOut', onComplete: restore, onInterrupt: restore });
}

export interface BurstOptions {
  count?: number;
  distance?: number;
  /** CSS colours, used in turn. */
  colors?: string[];
  /** An expanding ring behind the particles. */
  ring?: boolean;
  size?: number;
}

/** Particles flying out of the centre of `origin` (like, rating, confirm). Removed when done. */
export function burst(origin: HTMLElement | null | undefined, { count = 7, distance = 28, colors = ['var(--mk-accent)'], ring = true, size = 6 }: BurstOptions = {}) {
  if (!origin || !live()) return null;
  const layer = document.createElement('span');
  layer.setAttribute('aria-hidden', 'true');
  layer.dataset.mkBurst = '';
  Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'visible', display: 'grid', placeItems: 'center' });
  const positioned = getComputedStyle(origin).position !== 'static';
  const previousPosition = origin.style.position;
  if (!positioned) origin.style.position = 'relative';
  origin.append(layer);
  const cleanup = () => {
    layer.remove();
    if (!positioned) origin.style.position = previousPosition;
    if (origin.getAttribute('style') === '') origin.removeAttribute('style');
  };
  const timeline = gsap.timeline({ onComplete: cleanup, onInterrupt: cleanup });
  if (ring) {
    const circle = document.createElement('span');
    Object.assign(circle.style, { position: 'absolute', width: '100%', aspectRatio: '1', borderRadius: '50%', border: `2px solid ${colors[0]}` });
    layer.append(circle);
    timeline.fromTo(circle, { scale: 0.3, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.5, ease: 'power2.out' }, 0);
  }
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    for (const [k, scale] of [[0, 1], [1, 0.6]] as const) {
      const dot = document.createElement('span');
      Object.assign(dot.style, {
        position: 'absolute',
        width: `${size * scale}px`,
        height: `${size * scale}px`,
        borderRadius: '50%',
        background: colors[(i + k) % colors.length],
      });
      layer.append(dot);
      const reach = distance * (k ? 0.72 : 1);
      const turn = k ? 0.32 : 0;
      timeline.fromTo(
        dot,
        { x: 0, y: 0, scale: 0, opacity: 1 },
        { x: Math.cos(angle + turn) * reach, y: Math.sin(angle + turn) * reach, scale: 1, duration: 0.45, ease: 'power3.out' },
        0.05,
      );
      timeline.to(dot, { scale: 0, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.38);
    }
  }
  return timeline;
}

const rolling = new WeakMap<HTMLElement, gsap.core.Timeline>();

/**
 * Write `text` into `el`, rolling the characters that changed (up when the value
 * grew, down when it shrank). Unchanged characters stay; the final DOM is plain text.
 */
export function rollDigits(el: HTMLElement | null | undefined, text: string, direction: 1 | -1 = 1, duration = 0.5) {
  if (!el) return null;
  rolling.get(el)?.progress(1).kill();
  rolling.delete(el);
  const previous = el.textContent ?? '';
  if (previous === text || !live()) {
    el.textContent = text;
    return null;
  }
  // Right-aligned comparison: digits keep their place value.
  const width = Math.max(previous.length, text.length);
  const oldChars = previous.padStart(width, ' ');
  const newChars = text.padStart(width, ' ');
  el.textContent = '';
  const label = document.createElement('span');
  label.className = 'mk-sr-only';
  label.textContent = text;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.style.display = 'inline-flex';
  const moving: Array<[HTMLElement, HTMLElement]> = [];
  // Only the padding added for the alignment is skipped; spaces inside the text stay.
  const padding = Math.min(width - previous.length, width - text.length);
  for (let i = padding; i < width; i++) {
    const before = oldChars[i]!;
    const after = newChars[i]!;
    const cell = document.createElement('span');
    Object.assign(cell.style, { position: 'relative', display: 'inline-block', overflow: 'hidden', whiteSpace: 'pre' });
    const next = document.createElement('span');
    next.style.display = 'inline-block';
    next.textContent = after;
    cell.append(next);
    if (before !== after) {
      const old = document.createElement('span');
      Object.assign(old.style, { position: 'absolute', left: '0', top: '0', display: 'inline-block' });
      old.textContent = before;
      cell.append(old);
      moving.push([old, next]);
    }
    visual.append(cell);
  }
  el.append(label, visual);
  const timeline = gsap.timeline({
    onComplete: () => {
      el.textContent = text;
      rolling.delete(el);
    },
  });
  moving.forEach(([old, next], i) => {
    timeline.to(old, { yPercent: -100 * direction, opacity: 0, filter: 'blur(4px)', duration, ease: EASE.signature }, i * 0.03);
    timeline.fromTo(next, { yPercent: 100 * direction, opacity: 0, filter: 'blur(4px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration, ease: EASE.signature }, i * 0.03);
  });
  rolling.set(el, timeline);
  return timeline;
}
