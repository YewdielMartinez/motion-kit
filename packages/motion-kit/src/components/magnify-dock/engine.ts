import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * MagnifyDock: a macOS-style dock. A shelf of square tiles where the pointer
 * magnifies the tiles near it with a cosine falloff over `distance` px: they
 * grow from the baseline and push their neighbours, so the shelf widens on
 * both sides. Everything is transforms (no layout per frame): the rest layout
 * is measured once, the pointer is mapped back into it (solving the live
 * layout, so the tile under the pointer stays under it, also at the edges) and
 * the hump follows with a gsap.quickTo (`spring`, .14 s, power3). A pill label
 * pops above the tile (EASE.pop) and glides between tiles (EASE.swatch).
 * Activating a closed item presses it and launches it with two decaying hops;
 * an accent dot marks it open. Toolbar semantics with roving tabindex;
 * keyboard focus magnifies like a pointer on the focused tile. Touch: no
 * hover magnification, tap presses/bounces and shows the label briefly.
 */

export interface MagnifyDockItem {
  label: string;
  /** Material Symbols Rounded ligature, e.g. 'folder'. */
  icon?: string;
  /** Defaults to the label. */
  value?: string;
  /** Renders a link instead of a button. */
  href?: string;
  open?: boolean;
  disabled?: boolean;
  /** CSS background of the tile (a gradient of tokens). */
  tile?: string;
  /** CSS colour of the glyph. */
  color?: string;
  /** A divider instead of an item. */
  separator?: boolean;
}

export interface MagnifyDockSelectDetail {
  value: string;
  label: string;
  index: number;
  /** True when the activation opened it (and bounced). */
  launched: boolean;
  open: boolean;
}

export type MagnifyDockPosition = 'bottom' | 'left' | 'right';
export type MagnifyDockLabelPosition = 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'none';

export interface MagnifyDockOptions {
  /** Builds the items; without it the dock uses its <a>/<button> children (data-label, data-value, data-open). */
  items?: MagnifyDockItem[];
  /** Screen edge: 'bottom' (default) is horizontal; 'left' / 'right' are vertical. */
  position?: MagnifyDockPosition;
  /** Size of the tile under the pointer, as a multiple of the base size (1.8). */
  magnification?: number;
  /** Reach of the magnification in px, centre to centre (140). */
  distance?: number;
  /** Tile size in px (sets --mk-magnify-dock-size; 48 by default in CSS). */
  baseSize?: number;
  /** Space between tiles in px (--mk-magnify-dock-gap). */
  gap?: number;
  /** Shelf padding in px (--mk-magnify-dock-padding). */
  panelPadding?: number;
  /** Seconds the magnification takes to follow the pointer (0.14; 0 = instant). */
  spring?: number;
  /** Where the label pops: 'auto' (the side the tiles grow toward), a side or 'none'. */
  labelPosition?: MagnifyDockLabelPosition;
  /** Accessible name of the toolbar (default 'Dock'). */
  label?: string;
  /** Values of the open items (overrides data-open). */
  open?: string[];
  /** Mark launched items with a dot (default true). */
  indicator?: boolean;
  /** Launch bounce when a closed item is activated (default true). */
  bounce?: boolean;
  /** 'glass' (default, translucent and blurred) or 'solid' (tonal surface). */
  variant?: 'glass' | 'solid';
  /** Appended to the name of open items for screen readers (default 'abierta'). */
  openLabel?: string;
  onSelect?: (detail: MagnifyDockSelectDetail) => void;
}

export interface MagnifyDockInstance extends Instance {
  /** Mark an item open or closed (the dot appears or leaves). */
  setOpen(value: string, open?: boolean): void;
  /** Activate an item as a click would: launch bounce + open. */
  launch(value: string): void;
  /** Measure the rest layout again (after changing sizes by hand). */
  refresh(): void;
  readonly open: string[];
}

const ITEM = 'a, button';
const SEPARATOR = 'hr, [data-mk-dock-separator], [role="separator"]';
const LABEL_GAP = 10;

const focusVisible = (el: Element) => {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
};

const finite = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

interface Slot {
  el: HTMLElement;
  item: boolean;
  /** Rest offset and size along the dock. */
  start: number;
  size: number;
  /** Rest space up to the next slot. */
  gap: number;
  /** Rest offset and size across the dock. */
  cross: number;
  crossSize: number;
}

export function createMagnifyDock(root: HTMLElement | null, options: MagnifyDockOptions = {}): MagnifyDockInstance {
  const none = () => inert<MagnifyDockInstance>({ setOpen() {}, launch() {}, refresh() {}, open: [] });
  if (!root) {
    warnOnce('magnify-dock: missing root');
    return none();
  }
  registerMotion();
  const scope = createScope();
  const position: MagnifyDockPosition = options.position === 'left' || options.position === 'right' ? options.position : 'bottom';
  const vertical = position !== 'bottom';
  const magnification = finite(options.magnification, 1, 3, 1.8);
  const distance = finite(options.distance, 24, 800, 140);
  const spring = finite(options.spring, 0, 1.5, 0.14);
  const indicator = options.indicator !== false;
  const openText = options.openLabel ?? 'abierta';
  /** The side the tiles grow toward, and the opposite one. */
  const grow = position === 'bottom' ? 'top' : position === 'left' ? 'right' : 'left';
  const away = position === 'bottom' ? 'bottom' : position;
  const wanted = options.labelPosition ?? 'auto';
  const side = wanted === 'none' ? null : wanted === away ? away : grow;

  /** Put back only the inline properties the engine writes (React may own the rest of the style). */
  const keepStyle = (el: HTMLElement, props: string[]) => {
    const attribute = el.getAttribute('style');
    const css = el.style.cssText;
    const saved = props.map((prop) => [prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)] as const);
    scope.add(() => {
      for (const [prop, value, priority] of saved) {
        if (value) el.style.setProperty(prop, value, priority);
        else el.style.removeProperty(prop);
      }
      // Nobody else changed it: the attribute goes back byte for byte.
      if (el.style.cssText !== css) return;
      if (attribute === null) el.removeAttribute('style');
      else el.setAttribute('style', attribute);
    });
  };
  keepStyle(root, ['--mk-magnify-dock-size', '--mk-magnify-dock-gap', '--mk-magnify-dock-padding']);

  // ── Items from options ──────────────────────────────────────────────────────
  if (options.items?.length) {
    const built: HTMLElement[] = [];
    for (const data of options.items) {
      if (data.separator) {
        const divider = document.createElement('span');
        divider.dataset.mkDockSeparator = '';
        built.push(divider);
        continue;
      }
      const el = document.createElement(data.href ? 'a' : 'button');
      if (el instanceof HTMLAnchorElement) {
        el.href = data.href!;
        if (data.disabled) el.setAttribute('aria-disabled', 'true');
      } else {
        el.type = 'button';
        el.disabled = Boolean(data.disabled);
      }
      el.dataset.label = data.label;
      if (data.value) el.dataset.value = data.value;
      if (data.open) el.dataset.open = '';
      const tile = document.createElement('span');
      tile.dataset.mkDockTile = '';
      if (data.tile) tile.style.setProperty('--mk-magnify-dock-tile', data.tile);
      if (data.color) tile.style.setProperty('--mk-magnify-dock-icon', data.color);
      const glyph = document.createElement('span');
      glyph.setAttribute('aria-hidden', 'true');
      if (data.icon) {
        glyph.className = 'mk-icon';
        glyph.textContent = data.icon;
      } else {
        glyph.dataset.mkDockInitial = '';
        glyph.textContent = data.label.trim().charAt(0).toUpperCase();
      }
      tile.append(glyph);
      el.append(tile);
      built.push(el);
    }
    root.append(...built);
    scope.add(() => built.forEach((el) => el.remove()));
  }

  const entries = [...root.children].filter((el): el is HTMLElement => el instanceof HTMLElement && (el.matches(ITEM) || el.matches(SEPARATOR)));
  const items = entries.filter((el) => el.matches(ITEM) && !el.matches(SEPARATOR));
  if (!items.length) {
    warnOnce('magnify-dock: needs <a>/<button> children or `items`');
    scope.dispose();
    return none();
  }

  // ── Root ────────────────────────────────────────────────────────────────────
  if (Number.isFinite(options.baseSize)) root.style.setProperty('--mk-magnify-dock-size', `${options.baseSize}px`);
  if (Number.isFinite(options.gap)) root.style.setProperty('--mk-magnify-dock-gap', `${options.gap}px`);
  if (Number.isFinite(options.panelPadding)) root.style.setProperty('--mk-magnify-dock-padding', `${options.panelPadding}px`);
  scope.attr(root, 'role', 'toolbar');
  scope.attr(root, 'aria-orientation', vertical ? 'vertical' : 'horizontal');
  scope.attr(root, 'aria-label', options.label ?? root.getAttribute('aria-label') ?? 'Dock');
  scope.attr(root, 'data-mk-position', position);
  if (options.variant === 'solid') scope.attr(root, 'data-mk-variant', 'solid');

  const panel = document.createElement('span');
  panel.dataset.mkDockPanel = '';
  panel.setAttribute('aria-hidden', 'true');
  root.prepend(panel);
  const tip = document.createElement('span');
  tip.dataset.mkDockLabel = '';
  tip.dataset.mkSide = side ?? grow;
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  const bubble = document.createElement('span');
  bubble.dataset.mkDockLabelText = '';
  tip.append(bubble);
  if (side) root.append(tip);
  scope.add(() => {
    panel.remove();
    tip.remove();
  });

  // ── Items ───────────────────────────────────────────────────────────────────
  const labels = new Map<HTMLElement, string>();
  const tiles = new Map<HTMLElement, HTMLElement>();
  const labelOf = (el: HTMLElement) => (el.dataset.label ?? el.getAttribute('aria-label') ?? el.title ?? el.textContent ?? '').trim();
  const valueOf = (el: HTMLElement) => el.dataset.value ?? labels.get(el) ?? String(items.indexOf(el));
  const disabled = (el: HTMLElement) => (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true';

  for (const item of items) {
    labels.set(item, labelOf(item));
    keepStyle(item, ['transform', '--mk-dock-k']);
    scope.attr(item, 'data-mk-dock-item', '');
    scope.attr(item, 'tabindex', '-1');
    if (item instanceof HTMLButtonElement) scope.attr(item, 'type', item.getAttribute('type') ?? 'button');
    // A title would show the browser's tooltip over ours.
    if (item.title) scope.attr(item, 'title', null);
    let tile = [...item.children].find((child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute('data-mk-dock-tile'));
    // GSAP writes the transform (and resets the individual translate/rotate/scale) on the tile.
    if (tile) keepStyle(tile, ['transform', 'translate', 'rotate', 'scale', 'filter', 'opacity']);
    else {
      const wrap = document.createElement('span');
      wrap.dataset.mkDockTile = '';
      wrap.append(...item.childNodes);
      item.append(wrap);
      scope.add(() => {
        if (wrap.parentNode === item) wrap.replaceWith(...wrap.childNodes);
      });
      tile = wrap;
    }
    tiles.set(item, tile);
    const dot = document.createElement('span');
    dot.dataset.mkDockDot = '';
    dot.setAttribute('aria-hidden', 'true');
    item.append(dot);
    scope.add(() => dot.remove());
  }
  for (const divider of entries.filter((el) => !items.includes(el))) {
    scope.attr(divider, 'data-mk-dock-separator', '');
    scope.attr(divider, 'aria-orientation', vertical ? 'horizontal' : 'vertical');
    if (!(divider instanceof HTMLHRElement)) scope.attr(divider, 'role', 'separator');
  }

  // ── Open state and roving focus ───────────────────────────────────────────
  const open = new Set<string>(options.open ?? items.filter((item) => item.hasAttribute('data-open')).map(valueOf));
  const paintOpen = (item: HTMLElement) => {
    const on = open.has(valueOf(item));
    scope.attr(item, 'data-mk-open', on && indicator ? '' : null);
    const label = labels.get(item) ?? '';
    scope.attr(item, 'aria-label', on && indicator && label ? `${label}, ${openText}` : label || null);
  };
  items.forEach(paintOpen);

  let current = items.find((item) => !(item as HTMLButtonElement).disabled) ?? items[0]!;
  const rove = (to: HTMLElement) => {
    current = to;
    for (const item of items) item.setAttribute('tabindex', item === to ? '0' : '-1');
  };
  rove(current);

  // ── Geometry (rest layout; transforms never change it) ─────────────────────
  let slots: Slot[] = [];
  let rowStart = 0;
  let restLength = 0;
  let middle = 0;
  let rootCross = 0;
  const live: Array<{ centre: number; size: number }> = [];
  const measure = () => {
    slots = entries
      .filter((el) => el.isConnected)
      .map((el) => ({
        el,
        item: items.includes(el),
        start: vertical ? el.offsetTop : el.offsetLeft,
        size: vertical ? el.offsetHeight : el.offsetWidth,
        gap: 0,
        cross: vertical ? el.offsetLeft : el.offsetTop,
        crossSize: vertical ? el.offsetWidth : el.offsetHeight,
      }));
    slots.forEach((slot, i) => {
      const next = slots[i + 1];
      slot.gap = next ? next.start - (slot.start + slot.size) : 0;
    });
    const first = slots[0];
    const last = slots[slots.length - 1];
    rowStart = first?.start ?? 0;
    restLength = first && last ? last.start + last.size - rowStart : 0;
    middle = rowStart + restLength / 2;
    rootCross = vertical ? root.clientWidth : root.clientHeight;
    written.clear();
    lastKey = '';
  };
  const slotOf = (el: HTMLElement) => slots.find((slot) => slot.el === el);

  /** Cosine falloff: 1 under the pointer, 0 at `distance`. */
  const fall = (d: number) => (d >= distance ? 0 : (1 + Math.cos((Math.PI * d) / distance)) / 2);
  const sizeOf = (slot: Slot, u: number, k: number) => (slot.item ? slot.size * (1 + (magnification - 1) * k * fall(Math.abs(slot.start + slot.size / 2 - u))) : slot.size);

  /** Where the rest point `u` sits once the dock is fully magnified around `u`. */
  const project = (u: number) => {
    const sizes = slots.map((slot) => sizeOf(slot, u, 1));
    const length = restLength + sizes.reduce((sum, size, i) => sum + size - slots[i]!.size, 0);
    let cursor = middle - length / 2;
    let restEnd = rowStart;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]!;
      if (u < slot.start) return cursor + (u - restEnd);
      cursor += slot.start - restEnd;
      if (u <= slot.start + slot.size) return cursor + ((u - slot.start) * sizes[i]!) / slot.size;
      cursor += sizes[i]!;
      restEnd = slot.start + slot.size;
    }
    return cursor + (u - restEnd);
  };
  /** The rest point under the pointer (bisection: a pure function of the pointer, so the edges never jitter). */
  const solve = (px: number) => {
    let lo = rowStart - restLength;
    let hi = rowStart + restLength * 2;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      if (project(mid) < px) lo = mid;
      else hi = mid;
    }
    return Math.min(rowStart + restLength + distance, Math.max(rowStart - distance, (lo + hi) / 2));
  };
  const itemAt = (u: number) => {
    let best: Slot | null = null;
    let reach = Infinity;
    for (const slot of slots) {
      if (!slot.item) continue;
      const d = Math.abs(slot.start + slot.size / 2 - u);
      if (d < reach && d <= slot.size / 2 + Math.max(slot.gap, 4) / 2 + 0.5) {
        best = slot;
        reach = d;
      }
    }
    return best?.el ?? null;
  };

  // ── Motion state, rendered once per frame by a ticker listener ─────────────
  const state = { u: 0, k: 0, glide: 1 };
  const uTo = gsap.quickTo(state, 'u', { duration: spring, ease: 'power3.out' });
  let kTween: gsap.core.Tween | null = null;
  let glideTween: gsap.core.Tween | null = null;
  let tipFrom = 0;
  let tipMain = 0;
  let shown: HTMLElement | null = null;
  const written = new Map<HTMLElement, string>();
  let panelWritten = '';
  let tipWritten = '';
  let lastKey = '';

  const render = () => {
    if (!slots.length || !restLength) return;
    const k = state.k;
    const sizes = slots.map((slot) => sizeOf(slot, state.u, k));
    const length = restLength + sizes.reduce((sum, size, i) => sum + size - slots[i]!.size, 0);
    let cursor = middle - length / 2;
    live.length = 0;
    slots.forEach((slot, i) => {
      const size = sizes[i]!;
      const shift = cursor + size / 2 - (slot.start + slot.size / 2);
      const scale = size / slot.size;
      live.push({ centre: cursor + size / 2, size });
      const resting = Math.abs(shift) < 0.01 && Math.abs(scale - 1) < 0.0005;
      const transform = resting ? '' : `translate(${vertical ? '0px, ' : ''}${shift.toFixed(2)}px${vertical ? '' : ', 0px'}) scale(${scale.toFixed(4)})`;
      if (written.get(slot.el) !== transform) {
        written.set(slot.el, transform);
        slot.el.style.transform = transform;
        if (resting) slot.el.style.removeProperty('--mk-dock-k');
        else slot.el.style.setProperty('--mk-dock-k', scale.toFixed(4));
      }
      cursor += size + slot.gap;
    });
    const extra = (length - restLength) / 2;
    const inset = extra < 0.01 ? '' : `${(-extra).toFixed(2)}px`;
    if (inset !== panelWritten) {
      panelWritten = inset;
      panel.style.setProperty(vertical ? 'top' : 'left', inset);
      panel.style.setProperty(vertical ? 'bottom' : 'right', inset);
    }
    if (shown && side) {
      const at = slots.findIndex((slot) => slot.el === shown);
      const slot = slots[at];
      const box = live[at];
      if (slot && box) {
        tipMain = tipFrom + (box.centre - tipFrom) * state.glide;
        const grown = side === grow;
        const cross =
          side === 'top' ? (grown ? slot.cross + slot.crossSize - box.size - LABEL_GAP : -LABEL_GAP)
          : side === 'bottom' ? rootCross + LABEL_GAP
          : side === 'right' ? (grown ? slot.cross + box.size + LABEL_GAP : rootCross + LABEL_GAP)
          : grown ? slot.cross + slot.crossSize - box.size - LABEL_GAP : -LABEL_GAP;
        const key = `${tipMain.toFixed(1)}|${cross.toFixed(1)}`;
        if (key !== tipWritten) {
          tipWritten = key;
          tip.style.left = `${(vertical ? cross : tipMain).toFixed(1)}px`;
          tip.style.top = `${(vertical ? tipMain : cross).toFixed(1)}px`;
        }
      }
    }
  };

  let ticking = false;
  let idle = 0;
  const tick = () => {
    const key = `${state.u.toFixed(2)}|${state.k.toFixed(4)}|${state.glide.toFixed(4)}|${shown ? items.indexOf(shown) : -1}`;
    if (key === lastKey) {
      if (++idle > 2) {
        gsap.ticker.remove(tick);
        ticking = false;
      }
      return;
    }
    idle = 0;
    lastKey = key;
    render();
  };
  const wake = () => {
    idle = 0;
    if (ticking || scope.disposed) return;
    ticking = true;
    gsap.ticker.add(tick);
  };

  const follow = (u: number, snap = false) => {
    if (snap || reduced() || spring === 0) {
      uTo(u, u);
      state.u = u;
    } else uTo(u);
    wake();
  };
  const intensity = (to: number, duration: number) => {
    kTween?.kill();
    kTween = null;
    if (reduced() || duration === 0) state.k = to;
    else kTween = gsap.to(state, { k: to, duration, ease: to ? 'power3.out' : 'power2.out' });
    wake();
  };

  // ── Label ───────────────────────────────────────────────────────────────────
  let tipTimer: ReturnType<typeof setTimeout> | undefined;
  const showTip = (item: HTMLElement, linger = 0) => {
    clearTimeout(tipTimer);
    if (!side) return;
    const text = labels.get(item) ?? '';
    if (!text) return hideTip();
    const appearing = tip.hidden || !shown;
    const changed = shown !== item;
    shown = item;
    bubble.textContent = text;
    tip.hidden = false;
    const at = slots.findIndex((slot) => slot.el === item);
    const target = live[at]?.centre ?? (slots[at] ? slots[at]!.start + slots[at]!.size / 2 : 0);
    glideTween?.kill();
    if (appearing || reduced()) {
      tipFrom = target;
      state.glide = 1;
      tipWritten = '';
      gsap.killTweensOf(bubble);
      const from = side === 'top' ? { y: 6 } : side === 'bottom' ? { y: -6 } : side === 'right' ? { x: -6 } : { x: 6 };
      if (!reduced()) gsap.fromTo(bubble, { ...from, opacity: 0, scale: 0.7, filter: 'blur(4px)' }, { x: 0, y: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.3, ease: EASE.pop });
      else gsap.set(bubble, { x: 0, y: 0, opacity: 1, scale: 1, filter: 'none' });
    } else if (changed) {
      tipFrom = tipMain;
      state.glide = 0;
      glideTween = gsap.to(state, { glide: 1, duration: 0.32, ease: EASE.swatch });
      if (gsap.getProperty(bubble, 'opacity') !== 1) gsap.to(bubble, { x: 0, y: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.2, ease: EASE.pop, overwrite: 'auto' });
    }
    render();
    wake();
    if (linger) tipTimer = setTimeout(hideTip, linger);
  };
  const hideTip = () => {
    clearTimeout(tipTimer);
    shown = null;
    if (tip.hidden) return;
    if (reduced()) {
      tip.hidden = true;
      return;
    }
    gsap.to(bubble, {
      opacity: 0,
      scale: 0.85,
      filter: 'blur(4px)',
      duration: 0.16,
      ease: 'power2.in',
      overwrite: 'auto',
      onComplete: () => {
        if (!shown) tip.hidden = true;
      },
    });
  };
  const hover = (item: HTMLElement | null) => {
    if (item === shown) return;
    if (item) showTip(item);
    else hideTip();
  };

  // ── Activation: press, or the launch bounce ────────────────────────────────
  const bounces = new Map<HTMLElement, gsap.core.Timeline>();
  const bounce = (item: HTMLElement) => {
    const tile = tiles.get(item)!;
    if (reduced()) return;
    bounces.get(item)?.kill();
    gsap.killTweensOf(tile);
    const base = slotOf(item)?.size || tile.offsetHeight || 48;
    const axis = vertical ? 'x' : 'y';
    const toward = position === 'left' ? 1 : -1;
    const hop = base * 0.5 * toward;
    // Squash and stretch along the hop: the press, a high hop, a lower one, a soft landing.
    const squash = vertical ? { scaleX: 0.9, scaleY: 0.95 } : { scaleX: 0.95, scaleY: 0.9 };
    const land = vertical ? { scaleX: 0.94, scaleY: 1.04 } : { scaleX: 1.04, scaleY: 0.94 };
    const timeline = gsap.timeline({
      onComplete: () => {
        bounces.delete(item);
        gsap.set(tile, { clearProps: 'transform' });
      },
    });
    timeline
      .to(tile, { ...squash, duration: 0.1, ease: 'power2.out' })
      .to(tile, { [axis]: hop, scaleX: 1, scaleY: 1, duration: 0.3, ease: 'power2.out' })
      .to(tile, { [axis]: 0, duration: 0.26, ease: 'power2.in' })
      .to(tile, { ...land, duration: 0.06, ease: 'power1.out' })
      .to(tile, { [axis]: hop * 0.42, scaleX: 1, scaleY: 1, duration: 0.2, ease: 'power2.out' })
      .to(tile, { [axis]: 0, duration: 0.18, ease: 'power2.in' })
      .to(tile, { ...land, duration: 0.06, ease: 'power1.out' })
      .to(tile, { scaleX: 1, scaleY: 1, duration: 0.45, ease: EASE.click });
    bounces.set(item, timeline);
  };

  const notify = (item: HTMLElement, launched: boolean) => {
    const detail: MagnifyDockSelectDetail = { value: valueOf(item), label: labels.get(item) ?? '', index: items.indexOf(item), launched, open: open.has(valueOf(item)) };
    options.onSelect?.(detail);
    root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail }));
  };
  const activate = (item: HTMLElement) => {
    if (scope.disposed || disabled(item)) return;
    const value = valueOf(item);
    const launching = !open.has(value);
    if (launching && options.bounce !== false) bounce(item);
    else if (!bounces.has(item)) press(tiles.get(item));
    if (launching && indicator) {
      open.add(value);
      paintOpen(item);
    }
    notify(item, launching);
  };

  // ── Pointer, focus, keyboard ───────────────────────────────────────────────
  let inside = false;
  let keyboard: HTMLElement | null = null;
  let touched = false;
  const pointAt = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    return solve(vertical ? event.clientY - rect.top - root.clientTop : event.clientX - rect.left - root.clientLeft);
  };
  const itemOf = (target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<HTMLElement>('[data-mk-dock-item]') : null;
    return el && items.includes(el) ? el : null;
  };
  const enter = (event: PointerEvent) => {
    inside = true;
    if (!slots.length || !restLength) measure();
    const u = pointAt(event);
    follow(u, state.k < 0.02);
    intensity(1, Math.max(0.12, spring * 1.5));
    hover(itemAt(u));
  };
  const relax = () => {
    if (keyboard && root.contains(document.activeElement)) {
      const slot = slotOf(keyboard);
      if (slot) follow(slot.start + slot.size / 2);
      hover(keyboard);
      return;
    }
    intensity(0, 0.32);
    hover(null);
  };

  scope.on(root, 'pointerenter', (event) => {
    const e = event as PointerEvent;
    if (e.pointerType !== 'touch') enter(e);
  });
  scope.on(root, 'pointermove', (event) => {
    const e = event as PointerEvent;
    if (e.pointerType === 'touch') return;
    if (!inside) return enter(e);
    const u = pointAt(e);
    follow(u);
    hover(itemAt(u));
  });
  scope.on(root, 'pointerleave', (event) => {
    if ((event as PointerEvent).pointerType === 'touch') return;
    inside = false;
    relax();
  });
  scope.on(root, 'pointerdown', (event) => {
    touched = (event as PointerEvent).pointerType === 'touch';
  });
  scope.on(root, 'click', (event) => {
    const item = itemOf(event.target);
    if (!item) return;
    if (disabled(item)) {
      event.preventDefault();
      return;
    }
    rove(item);
    activate(item);
    if (touched) {
      touched = false;
      if (!slots.length) measure();
      showTip(item, 1200);
    }
  });
  scope.on(root, 'focusin', (event) => {
    const item = itemOf(event.target);
    if (!item) return;
    rove(item);
    if (!focusVisible(item)) return;
    keyboard = item;
    if (inside) return;
    if (!slots.length || !restLength) measure();
    const slot = slotOf(item);
    if (slot) follow(slot.start + slot.size / 2, state.k < 0.02);
    intensity(1, Math.max(0.12, spring * 1.5));
    hover(item);
  });
  scope.on(root, 'focusout', (event) => {
    if (root.contains((event as FocusEvent).relatedTarget as Node | null)) return;
    keyboard = null;
    if (!inside) relax();
  });
  scope.on(root, 'keydown', (event) => {
    const e = event as KeyboardEvent;
    const item = itemOf(e.target);
    if (!item) return;
    if (e.key === ' ' && item instanceof HTMLAnchorElement) {
      e.preventDefault();
      item.click();
      return;
    }
    const reachable = items.filter((el) => !(el as HTMLButtonElement).disabled);
    const at = reachable.indexOf(item);
    const forward = vertical ? 'ArrowDown' : 'ArrowRight';
    const back = vertical ? 'ArrowUp' : 'ArrowLeft';
    const next =
      e.key === forward ? reachable[(at + 1) % reachable.length]
      : e.key === back ? reachable[(at - 1 + reachable.length) % reachable.length]
      : e.key === 'Home' ? reachable[0]
      : e.key === 'End' ? reachable[reachable.length - 1]
      : null;
    if (!next) return;
    e.preventDefault();
    rove(next);
    next.focus();
  });

  if (typeof ResizeObserver === 'function') {
    scope.observe(
      new ResizeObserver(() => {
        measure();
        render();
      }),
    ).observe(root);
  }

  scope.add(() => {
    gsap.ticker.remove(tick);
    ticking = false;
    clearTimeout(tipTimer);
    uTo.tween.kill();
    kTween?.kill();
    glideTween?.kill();
    gsap.killTweensOf(state);
    gsap.killTweensOf(bubble);
    for (const timeline of bounces.values()) timeline.kill();
    bounces.clear();
    for (const tile of tiles.values()) gsap.killTweensOf(tile);
  });
  scope.attr(root, 'data-mk-ready', '');
  measure();

  const find = (value: string) => items.find((item) => valueOf(item) === value);
  return {
    setOpen(value, on = true) {
      const item = find(value);
      if (!item || scope.disposed) return;
      if (on) open.add(value);
      else open.delete(value);
      paintOpen(item);
    },
    launch(value) {
      const item = find(value);
      if (item) activate(item);
    },
    refresh() {
      measure();
      render();
    },
    get open() {
      return items.map(valueOf).filter((value) => open.has(value));
    },
    destroy: () => scope.dispose(),
  };
}
