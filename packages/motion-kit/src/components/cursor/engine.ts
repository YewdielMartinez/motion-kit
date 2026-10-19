import { gsap, registerMotion } from '../../core/gsap';
import { subscribe } from '../../core/loop';
import { motionSpring } from '../../core/physics-spring';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';
import { ICON_PATHS } from '../icons';

/*
 * Two cursors.
 * chip (Dousan): the system cursor stays; over [data-mk-cursor="Label"] a glass
 * chip with the label follows the pointer on a Motion 800/35 spring, popping in
 * from scale .8 (500/30); data-mk-cursor-shape="circle" makes it a 96 px disc;
 * it stays 10 px inside the window; its ink is the accent on light backgrounds
 * and white on dark ones (Dousan's luminance test).
 * dot (Siena): inside its zone a disc replaces the cursor and eases after it
 * (lerp .2 a frame) with a word (data-mk-cursor or `text`); pressing shrinks it
 * to .7, drops the word and slides two arrows in; [data-mk-cursor-hide] hides it.
 * Off on touch screens and with reduced motion.
 */

export type CursorVariant = 'chip' | 'dot';

export interface CursorOptions {
  variant?: CursorVariant;
  /** Where it works. chip: the document; dot: the host's parent. */
  zone?: Element | null;
  /** dot: the word when nothing under the pointer gives one. */
  text?: string;
  /** dot: arrows shown while pressed. */
  arrows?: 'x' | 'y' | 'none';
}

export interface CursorInstance extends Instance {
  readonly visible: boolean;
  readonly label: string;
  readonly position: { x: number; y: number };
  readonly tone: 'light' | 'dark';
  /** One frame (dt = 1 at 60 Hz); the shared ticker calls it. */
  update(dt?: number): void;
}

const svg = (extra = '') =>
  `<svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"${extra}><path d="${ICON_PATHS.send}"/></svg>`;

/** Dousan: the first background with alpha > .1 up the tree; light when (299R + 587G + 114B) / 1000 > 180. */
function backgroundTone(el: Element | null): 'light' | 'dark' {
  if (!el) return 'light';
  if (el.closest('img, video, picture, canvas')) return 'dark';
  for (let node: Element | null = el; node; node = node.parentElement) {
    const match = getComputedStyle(node).backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!match) continue;
    const alpha = match[4] === undefined ? 1 : parseFloat(match[4]);
    if (alpha <= 0.1) continue;
    const luminance = (Number(match[1]) * 299 + Number(match[2]) * 587 + Number(match[3]) * 114) / 1000;
    return luminance > TIMING.cursor.light ? 'light' : 'dark';
  }
  return 'light';
}

export function createCursor(host: HTMLElement | null, options: CursorOptions = {}): CursorInstance {
  const variant = options.variant ?? 'chip';
  const idle = inert<CursorInstance>({ visible: false, label: '', position: { x: 0, y: 0 }, tone: 'light', update() {} });
  if (!host) {
    warnOnce('cursor: missing element');
    return idle;
  }
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (coarse || reduced()) return idle;
  registerMotion();
  const scope = createScope();
  const t = TIMING.cursor;
  const zone = options.zone ?? (variant === 'dot' ? (host.parentElement ?? document.body) : document.documentElement);
  scope.attr(host, 'class', [host.getAttribute('class'), 'mk-cursor', `mk-cursor--${variant}`].filter(Boolean).join(' '));
  scope.attr(host, 'aria-hidden', 'true');

  const pointer = { x: -100, y: -100, placed: false };
  const position = { x: -100, y: -100 };
  const velocity = { x: 0, y: 0 };
  let visible = false;
  let label = '';
  let tone: 'light' | 'dark' = 'light';
  const made: Element[] = [];

  // ── Markup ────────────────────────────────────────────────────────────────
  let chip: HTMLElement | null = null;
  let chipLabel: HTMLElement | null = null;
  let chipIcon: HTMLElement | null = null;
  let word: HTMLElement | null = null;
  const size = { width: 0, height: 0 };
  if (variant === 'chip') {
    chip = document.createElement('span');
    chip.className = 'mk-cursor__chip mk-glass';
    chip.innerHTML =
      '<span class="mk-glass__shadow" aria-hidden="true"></span><span class="mk-cursor__icon mk-icon"></span><span class="mk-cursor__label"></span>';
    chipIcon = chip.querySelector('.mk-cursor__icon');
    chipLabel = chip.querySelector('.mk-cursor__label');
    host.append(chip);
    made.push(chip);
    gsap.set(chip, { autoAlpha: 0, scale: 0.8 });
  } else {
    const arrows = options.arrows ?? 'y';
    scope.attr(host, 'data-mk-arrows', arrows);
    scope.attr(zone, 'data-mk-cursor-zone', '');
    const dot = document.createElement('span');
    dot.className = 'mk-cursor__dot';
    dot.innerHTML =
      arrows === 'none'
        ? '<span class="mk-cursor__circle"></span><span class="mk-cursor__text"><span class="mk-cursor__word"></span></span>'
        : `<span class="mk-cursor__circle"></span><span class="mk-cursor__arrow mk-cursor__arrow--start">${svg()}</span><span class="mk-cursor__text"><span class="mk-cursor__word"></span></span><span class="mk-cursor__arrow mk-cursor__arrow--end">${svg()}</span>`;
    word = dot.querySelector('.mk-cursor__word');
    if (word) word.textContent = options.text ?? '';
    host.append(dot);
    made.push(dot);
    scope.attr(host, 'data-mk-hidden', '');
  }

  // ── Chip ──────────────────────────────────────────────────────────────────
  const appear = motionSpring(...TIMING.springs.cursorAppear);
  const showChip = (next: HTMLElement | null) => {
    if (!chip || !chipLabel || !chipIcon) return;
    const text = next?.dataset.mkCursor ?? '';
    if (text) {
      label = text;
      chipLabel.textContent = text;
      chipIcon.textContent = next?.dataset.mkCursorIcon ?? '';
      chip.classList.toggle('mk-cursor__chip--circle', next?.dataset.mkCursorShape === 'circle');
      const box = chip.getBoundingClientRect();
      size.width = box.width;
      size.height = box.height;
    }
    if (Boolean(text) === visible) return;
    visible = Boolean(text);
    if (!visible) label = '';
    gsap.to(chip, {
      autoAlpha: visible ? 1 : 0,
      scale: visible ? 1 : 0.8,
      duration: appear.duration,
      ease: appear.ease,
      overwrite: 'auto',
    });
  };

  // ── Dot ───────────────────────────────────────────────────────────────────
  let inZone = false;
  let overHide = false;
  const syncDot = () => scope.attr(host, 'data-mk-hidden', inZone && !overHide ? null : '');
  const wordFor = (target: Element | null) => {
    if (!word) return;
    const source = target?.closest<HTMLElement>('[data-mk-cursor]');
    word.textContent = source && zone.contains(source) ? (source.dataset.mkCursor ?? '') : (options.text ?? '');
  };

  // ── Events ────────────────────────────────────────────────────────────────
  const place = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!pointer.placed) {
      pointer.placed = true;
      if (variant === 'dot') {
        position.x = pointer.x;
        position.y = pointer.y;
      }
    }
  };
  scope.on(window, 'pointermove', (event) => place(event as PointerEvent), { passive: true });
  const overTarget = variant === 'chip' ? document : zone;
  scope.on(overTarget, 'pointerover', (event) => {
    const target = event.target as Element | null;
    if (variant === 'chip') {
      const source = target?.closest<HTMLElement>('[data-mk-cursor]') ?? null;
      showChip(source && zone.contains(source) ? source : null);
      return;
    }
    overHide = Boolean(target?.closest('[data-mk-cursor-hide]'));
    wordFor(target);
    syncDot();
  });
  if (variant === 'dot') {
    scope.on(zone, 'pointerenter', (event) => {
      place(event as PointerEvent);
      inZone = true;
      visible = true;
      syncDot();
    });
    scope.on(zone, 'pointerleave', () => {
      inZone = false;
      visible = false;
      scope.attr(host, 'data-mk-pressed', null);
      syncDot();
    });
    scope.on(zone, 'pointerdown', () => scope.attr(host, 'data-mk-pressed', ''));
    scope.on(window, 'pointerup', () => scope.attr(host, 'data-mk-pressed', null));
  }

  // ── Frame ─────────────────────────────────────────────────────────────────
  const [stiffness, damping] = TIMING.springs.cursorFollow;
  const update = (dt = 1) => {
    if (variant === 'chip') {
      // Dousan keeps the chip inside the window, 10 px from its edges.
      const halfW = size.width / 2 + t.gutter;
      const halfH = size.height / 2 + t.gutter;
      const tx = size.width ? Math.min(Math.max(pointer.x, halfW), innerWidth - halfW) : pointer.x;
      const ty = size.height ? Math.min(Math.max(pointer.y, halfH), innerHeight - halfH) : pointer.y;
      // Motion's spring, integrated in small steps.
      const steps = Math.max(1, Math.ceil(dt * 4));
      const h = dt / 60 / steps;
      for (let i = 0; i < steps; i++) {
        velocity.x += (stiffness * (tx - position.x) - damping * velocity.x) * h;
        velocity.y += (stiffness * (ty - position.y) - damping * velocity.y) * h;
        position.x += velocity.x * h;
        position.y += velocity.y * h;
      }
      if (visible && typeof document.elementFromPoint === 'function') {
        tone = backgroundTone(document.elementFromPoint(pointer.x, pointer.y));
        if (chip && chip.dataset.mkTone !== tone) chip.dataset.mkTone = tone;
      }
    } else {
      const step = 1 - Math.pow(1 - t.dotLerp, dt);
      position.x += (pointer.x - position.x) * step;
      position.y += (pointer.y - position.y) * step;
    }
    host.style.transform = `translate3d(${position.x.toFixed(2)}px, ${position.y.toFixed(2)}px, 0) translate(-50%, -50%)`;
  };
  scope.add(subscribe(update));
  update(0);
  host.dataset.mkReady = '';

  return {
    get visible() {
      return visible;
    },
    get label() {
      return label;
    },
    get position() {
      return { ...position };
    },
    get tone() {
      return tone;
    },
    update,
    destroy() {
      if (chip) gsap.killTweensOf(chip);
      scope.dispose();
      for (const node of made.splice(0)) node.remove();
      host.style.removeProperty('transform');
      if (host.getAttribute('style') === '') host.removeAttribute('style');
      delete host.dataset.mkReady;
    },
  };
}
