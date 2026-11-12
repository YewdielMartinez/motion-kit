import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press } from '../../motion/micro';
import { createGlassFilter, isSurface, mapsFor, supportsLiquidGlass, type FilterLook, type GlassFilter, type LiquidSurface } from './refraction';

/*
 * Liquid glass: any element becomes a refracting glass surface. The backdrop
 * goes through an SVG filter (refraction.ts: displacement + specular maps from
 * a surface height and a refractive index, after archisvaze/liquid-glass, MIT)
 * applied with `backdrop-filter: var(--mk-liquid-filter)` on ::after; ::before
 * carries the tint, the inner glow and the sheen, and the content sits above.
 * Maps are rebuilt only when the size changes (ResizeObserver, one per frame)
 * and shared between identical shapes. Outside Chromium (or fallback: 'force')
 * the same layers use blur + saturate and a CSS rim, so it still reads as glass.
 *
 * Buttons (.mk-liquid-glass--button, <button>, <a href>) press with the kit's
 * click bounce. `movable` turns the surface into a lens: pointer drag with
 * capture, arrows when focused (Shift: 32 px), kept inside its offset parent;
 * lifting grows it on the pop curve and releasing settles it (interruptible).
 */

export type { LiquidSurface } from './refraction';

export interface LiquidGlassOptions {
  /** Depth of the flat glass (px). Default 48. */
  thickness?: number;
  /** Width of the curved rim (px), clamped to the corner radius. Default 36. */
  bezel?: number;
  /** Refractive index (1 = air). Default 1.9. */
  ior?: number;
  /** Blur of the backdrop before it is bent (px). Default 0.6. */
  blur?: number;
  /** Strength of the rim highlight, 0–1. Default 0.6. */
  specularOpacity?: number;
  /** Saturation of what the rim shows. Default 4. */
  specularSaturation?: number;
  /** Tint colour (any CSS colour). Default: the theme's surface. */
  tint?: string;
  /** Tint strength, 0–1. Default 0.12 (CSS --mk-liquid-tint-opacity). */
  tintOpacity?: number;
  /** Profile of the rim. Default 'squircle'. */
  surface?: LiquidSurface;
  /** Multiplier on the displacement. Default 1. */
  scale?: number;
  /** Corner radius (px). Default: the element's computed border-radius. */
  radius?: number;
  /** Light direction for the rim (degrees, 90 = from the top). Default 60. */
  lightAngle?: number;
  /** 'force' always uses the blur fallback. Default 'auto' (SVG in Chromium). */
  fallback?: 'auto' | 'force';
  /** Pointer and arrow keys move it inside its offset parent (a lens). */
  movable?: boolean;
  /** Accessible name of a movable lens. Default 'Lente de cristal'. */
  label?: string;
  /** A movable lens moved (offset from where it was laid out, px). */
  onMove?: (position: { x: number; y: number }) => void;
}

export interface LiquidGlassInstance extends Instance {
  /** 'svg' refracts; 'fallback' blurs (other browsers, no canvas, or forced). */
  readonly mode: 'svg' | 'fallback';
  /** Change options in place (no rebuild unless the shape changed). */
  setOptions(options: LiquidGlassOptions): void;
  /** Measure again and rebuild the maps if the shape changed. */
  refresh(): void;
  /** Move a movable lens to an offset (px); animated unless `instant`. */
  moveTo(x: number, y: number, instant?: boolean): void;
  readonly position: { x: number; y: number };
}

const DEFAULTS = {
  thickness: 48,
  bezel: 36,
  ior: 1.9,
  blur: 0.6,
  specularOpacity: 0.6,
  specularSaturation: 4,
  scale: 1,
  lightAngle: 60,
  surface: 'squircle' as LiquidSurface,
};

type Resolved = typeof DEFAULTS & Pick<LiquidGlassOptions, 'tint' | 'tintOpacity' | 'radius' | 'fallback' | 'label' | 'onMove'>;

const finite = (value: unknown, fallback: number, min = -Infinity, max = Infinity) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function resolveLiquidOptions(options: LiquidGlassOptions): Resolved {
  return {
    thickness: finite(options.thickness, DEFAULTS.thickness, 0, 400),
    bezel: finite(options.bezel, DEFAULTS.bezel, 1, 200),
    ior: finite(options.ior, DEFAULTS.ior, 1, 4),
    blur: finite(options.blur, DEFAULTS.blur, 0, 40),
    specularOpacity: finite(options.specularOpacity, DEFAULTS.specularOpacity, 0, 1),
    specularSaturation: finite(options.specularSaturation, DEFAULTS.specularSaturation, 0, 20),
    scale: finite(options.scale, DEFAULTS.scale, 0, 4),
    lightAngle: finite(options.lightAngle, DEFAULTS.lightAngle),
    surface: isSurface(options.surface) ? options.surface : DEFAULTS.surface,
    tint: options.tint || undefined,
    tintOpacity: typeof options.tintOpacity === 'number' && Number.isFinite(options.tintOpacity) ? Math.min(1, Math.max(0, options.tintOpacity)) : undefined,
    radius: typeof options.radius === 'number' && Number.isFinite(options.radius) && options.radius >= 0 ? options.radius : undefined,
    fallback: options.fallback === 'force' ? 'force' : 'auto',
    label: options.label,
    onMove: options.onMove,
  };
}

/** Corner radius in px from a computed `border-top-left-radius` ("24px", "50%", "999px 999px"). */
export function radiusFrom(value: string, width: number, height: number) {
  const first = value.trim().split(/\s+/)[0] ?? '0';
  const amount = Number.parseFloat(first);
  if (!Number.isFinite(amount)) return 0;
  const px = first.endsWith('%') ? (amount / 100) * Math.min(width, height) : amount;
  return Math.max(0, Math.min(px, width / 2, height / 2));
}

let sequence = 0;
const KEY_STEP = 8;
/**
 * While the element keeps resizing (a pill collapsing in a sticky header),
 * new maps are built at most this often: each build encodes two PNGs on the
 * main thread (~5-10 ms). The first change builds at once and the final size
 * always gets its own build.
 */
export const RESIZE_REBUILD_MS = 80;
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function createLiquidGlass(root: HTMLElement | null, options: LiquidGlassOptions = {}): LiquidGlassInstance {
  if (!root) {
    warnOnce('liquid-glass: missing root');
    return inert({ mode: 'fallback', setOptions() {}, refresh() {}, moveTo() {}, position: { x: 0, y: 0 } });
  }
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });
  scope.attr(root, 'style', root.getAttribute('style'));
  // GSAP keeps its own transform cache: clear it before the style comes back.
  scope.add(() => {
    gsap.killTweensOf(root);
    gsap.set(root, { clearProps: 'transform,scale' });
  });
  scope.attr(root, 'data-mk-ready', '');

  let given: LiquidGlassOptions = { ...options };
  let opts = resolveLiquidOptions(given);
  const id = `mk-liquid-${++sequence}`;
  let filter: GlassFilter | null = null;
  let mode: 'svg' | 'fallback' = 'fallback';
  let shape = '';
  let frame = 0;
  let lastBuild = -Infinity;

  const look = (): FilterLook => ({ blur: opts.blur, scale: opts.scale, specularOpacity: opts.specularOpacity, specularSaturation: opts.specularSaturation });
  const paintVars = () => {
    if (opts.tint) root.style.setProperty('--mk-liquid-tint', opts.tint);
    else root.style.removeProperty('--mk-liquid-tint');
    if (opts.tintOpacity !== undefined) root.style.setProperty('--mk-liquid-tint-opacity', String(opts.tintOpacity));
    else root.style.removeProperty('--mk-liquid-tint-opacity');
    root.style.setProperty('--mk-liquid-frost', `${Math.max(2, opts.blur * 6 + 4).toFixed(1)}px`);
  };
  const setMode = (next: 'svg' | 'fallback') => {
    mode = next;
    root.setAttribute('data-mk-liquid', next);
    if (next === 'svg' && filter) root.style.setProperty('--mk-liquid-filter', `url(#${filter.id})`);
    else root.style.removeProperty('--mk-liquid-filter');
  };
  scope.attr(root, 'data-mk-liquid', null);

  /** Measure and (re)build the maps when the shape changed. */
  const build = () => {
    frame = 0;
    if (!filter || scope.disposed) return;
    const width = Math.round(root.offsetWidth);
    const height = Math.round(root.offsetHeight);
    if (width < 2 || height < 2) return;
    const radius = opts.radius ?? radiusFrom(getComputedStyle(root).borderTopLeftRadius, width, height);
    const next = { width, height, radius: Math.min(radius, width / 2, height / 2), thickness: opts.thickness, bezel: opts.bezel, ior: opts.ior, surface: opts.surface, lightAngle: opts.lightAngle };
    const key = JSON.stringify(next);
    if (key === shape) return;
    shape = key;
    lastBuild = clock();
    const maps = mapsFor(next);
    if (!maps) {
      // No 2D canvas: blur instead of a filter that would only shift the backdrop.
      filter.remove();
      filter = null;
      setMode('fallback');
      return;
    }
    filter.setMaps(maps);
  };
  const schedule = () => {
    if (frame || !filter) return;
    frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(build) : 0;
    if (!frame) build();
  };
  // Size changes: throttled (leading + trailing), see RESIZE_REBUILD_MS.
  let resizeTimer: ReturnType<typeof setTimeout> | 0 = 0;
  const onResize = () => {
    if (frame || resizeTimer || !filter) return;
    const wait = lastBuild + RESIZE_REBUILD_MS - clock();
    if (wait <= 0) schedule();
    else
      resizeTimer = setTimeout(() => {
        resizeTimer = 0;
        schedule();
      }, wait);
  };
  scope.add(() => {
    if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    frame = 0;
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = 0;
  });

  const startFilter = () => {
    const wanted = opts.fallback !== 'force' && supportsLiquidGlass();
    if (wanted && !filter) {
      filter = createGlassFilter(id, look());
      shape = '';
      setMode('svg');
      schedule();
    } else if (!wanted && filter) {
      filter.remove();
      filter = null;
      setMode('fallback');
    } else if (!filter) setMode('fallback');
  };
  scope.add(() => {
    filter?.remove();
    filter = null;
  });
  paintVars();
  startFilter();
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(onResize)).observe(root);

  // Buttons press with the kit's click bounce.
  const isButton = root.classList.contains('mk-liquid-glass--button') || root.matches('button, a[href], [role="button"]');
  if (isButton) {
    scope.on(root, 'click', () => {
      if (root.matches(':disabled, [aria-disabled="true"]')) return;
      keep(press(root));
    });
  }

  // A movable lens.
  const position = { x: 0, y: 0 };
  let glide: gsap.core.Tween | null = null;
  const place = () => {
    root.style.translate = `${Number(position.x.toFixed(2))}px ${Number(position.y.toFixed(2))}px`;
  };
  /** How far the lens can move from where it is now and stay inside its offset parent. */
  const room = () => {
    const parent = (root.offsetParent as HTMLElement | null) ?? root.parentElement;
    if (!parent) return { left: -Infinity, right: Infinity, up: -Infinity, down: Infinity };
    const box = parent.getBoundingClientRect();
    const own = root.getBoundingClientRect();
    const left = box.left + parent.clientLeft;
    const top = box.top + parent.clientTop;
    // Measured without the lift so the bounds do not shrink while it is held.
    const scale = Number(gsap.getProperty(root, 'scale')) || 1;
    const w = own.width / scale;
    const h = own.height / scale;
    const cx = own.left + own.width / 2;
    const cy = own.top + own.height / 2;
    return {
      left: left - (cx - w / 2),
      right: left + parent.clientWidth - (cx + w / 2),
      up: top - (cy - h / 2),
      down: top + parent.clientHeight - (cy + h / 2),
    };
  };
  const emitMove = (at: { x: number; y: number } = position) => {
    const detail = { x: Math.round(at.x), y: Math.round(at.y) };
    opts.onMove?.(detail);
    root.dispatchEvent(new CustomEvent('mk:move', { bubbles: true, detail }));
  };
  const target = { x: 0, y: 0 };
  const moveTo = (x: number, y: number, instant = false) => {
    if (scope.disposed) return;
    glide?.kill();
    target.x = x;
    target.y = y;
    if (instant || reduced()) {
      position.x = x;
      position.y = y;
      place();
      return;
    }
    glide = gsap.to(position, { x, y, duration: 0.35, ease: EASE.swatch, onUpdate: place });
    keep(glide);
  };

  if (options.movable) {
    scope.attr(root, 'data-mk-liquid-drag', '');
    if (!root.matches('a[href], button, input, select, textarea, [tabindex]')) scope.attr(root, 'tabindex', '0');
    if (!root.hasAttribute('role')) scope.attr(root, 'role', 'group');
    scope.attr(root, 'aria-roledescription', 'lente arrastrable');
    if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) scope.attr(root, 'aria-label', opts.label ?? 'Lente de cristal');
    scope.attr(root, 'aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
    scope.add(() => {
      glide?.kill();
      gsap.killTweensOf(root, 'scale');
    });

    let drag: { pointer: number; startX: number; startY: number; x: number; y: number; bounds: ReturnType<typeof room> } | null = null;
    const lift = (on: boolean) => {
      root.toggleAttribute('data-mk-dragging', on);
      if (reduced()) return;
      gsap.killTweensOf(root, 'scale');
      keep(on ? gsap.to(root, { scale: 1.04, duration: 0.3, ease: EASE.pop }) : gsap.to(root, { scale: 1, duration: 0.5, ease: EASE.click, clearProps: 'scale' }));
    };
    const end = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      if (root.hasPointerCapture?.(event.pointerId)) root.releasePointerCapture(event.pointerId);
      drag = null;
      lift(false);
      emitMove();
    };
    scope.on(root, 'pointerdown', (event) => {
      if (event.button !== 0 || drag) return;
      glide?.kill();
      drag = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, x: position.x, y: position.y, bounds: room() };
      target.x = position.x;
      target.y = position.y;
      root.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      root.focus({ preventScroll: true });
      lift(true);
    });
    scope.on(root, 'pointermove', (event) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      const { bounds } = drag;
      const dx = Math.min(bounds.right, Math.max(bounds.left, event.clientX - drag.startX));
      const dy = Math.min(bounds.down, Math.max(bounds.up, event.clientY - drag.startY));
      position.x = target.x = drag.x + dx;
      position.y = target.y = drag.y + dy;
      place();
    });
    scope.on(root, 'pointerup', end);
    scope.on(root, 'dragstart', (event) => event.preventDefault());
    scope.on(root, 'pointercancel', end);
    scope.on(root, 'lostpointercapture', end);
    scope.add(() => {
      if (drag && root.hasPointerCapture?.(drag.pointer)) root.releasePointerCapture(drag.pointer);
      drag = null;
    });
    scope.on(root, 'keydown', (event) => {
      const { key, shiftKey } = event as KeyboardEvent;
      const step = shiftKey ? KEY_STEP * 4 : KEY_STEP;
      const delta = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, [number, number]>)[key];
      if (!delta || drag) return;
      event.preventDefault();
      // Bounds come from where the lens is drawn now; a running glide continues from its target.
      const bounds = room();
      const x = Math.min(position.x + bounds.right, Math.max(position.x + bounds.left, target.x + delta[0]));
      const y = Math.min(position.y + bounds.down, Math.max(position.y + bounds.up, target.y + delta[1]));
      moveTo(x, y);
      emitMove(target);
    });
  }

  return {
    get mode() {
      return mode;
    },
    setOptions(next) {
      if (scope.disposed) return;
      const before = opts;
      // Keys passed as undefined go back to their defaults; keys left out stay.
      given = { ...given, ...next, movable: options.movable };
      opts = resolveLiquidOptions(given);
      paintVars();
      if (before.fallback !== opts.fallback) startFilter();
      filter?.setLook(look());
      if (before.thickness !== opts.thickness || before.bezel !== opts.bezel || before.ior !== opts.ior || before.surface !== opts.surface || before.radius !== opts.radius || before.lightAngle !== opts.lightAngle) schedule();
    },
    refresh() {
      shape = '';
      build();
    },
    moveTo,
    get position() {
      return { x: position.x, y: position.y };
    },
    destroy: () => scope.dispose(),
  };
}
