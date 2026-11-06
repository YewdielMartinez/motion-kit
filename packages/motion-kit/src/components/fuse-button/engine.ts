import { gsap, EASE, ELASTIC, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { burst, press, shake } from '../../motion/micro';
import { createGoo } from '../blob-nav/goo';
import { createBloomButton } from './bloom';
import { ICONS, VARS, finite, isPromise } from './shared';

/*
 * FuseButton: pill buttons that fuse into one like a liquid and split again.
 * Two real <button>s sit over a blob layer with the kit's goo filter
 * (components/blob-nav/goo.ts); only the blobs melt, the labels stay sharp.
 * - fuse: [Cancelar] [Confirmar]. The primary reaches for its neighbour
 *   (inner edges first, power2.in), a bridge forms, the outer edges catch up
 *   on the swatch curve and the merged pill squashes and wobbles (elastic);
 *   it shows a spinner while onConfirm's promise runs, then "Hecho" (check
 *   drawn, burst) or the error (tint + shake). After resetAfter it divides
 *   again: the outer edges push out first, the neck thins, overshoots and
 *   snaps, the goo cools so the pills rest sharp.
 * - split: one button (Eliminar) divides like a cell into [Cancelar]
 *   [Sí, eliminar]; Cancelar (or Escape, or a click outside) fuses it back,
 *   confirming fuses both into the result.
 * Focus follows the resulting button, a polite status says each state, the
 * footprint (the widest state) never changes, so nothing around it reflows.
 * Every move retargets from where the shapes are. Reduced motion: states
 * change at once, no goo.
 * - bloom (bloom.ts): one pill the content is born from, as a liquid.
 */

export type FuseButtonState = 'idle' | 'open' | 'loading' | 'success' | 'error';

export interface FuseButtonLabels {
  /** fuse: the main button (Confirmar). split: the button that opens (Eliminar). */
  primary?: string;
  /** The cancel button (Cancelar). */
  secondary?: string;
  /** split: the confirming choice (Sí, eliminar). */
  confirm?: string;
  /** Shown while onConfirm runs (beside the spinner). */
  loading?: string;
  success?: string;
  error?: string;
  /** split: announced when it opens (default "¿Eliminar? Cancelar o Sí, eliminar"). */
  prompt?: string;
  /** bloom: second line of the main pill. */
  sublabel?: string;
  /** bloom: title of the panel. */
  header?: string;
  /** bloom: shown in the panel when no item is left. */
  empty?: string;
  /** bloom, hold: on the button while releasing would cancel (default "Suelta para cancelar"). */
  release?: string;
  /** bloom: name of the round close button (default "Cerrar"). */
  close?: string;
  /** bloom: name of an item's remove button; {label} is the item (default "Quitar {label}"). */
  remove?: string;
  /** bloom: announced after removing; {label} and {count} (default "{label} quitado. Quedan {count}."). */
  removed?: string;
  /** bloom: announced after choosing; {label} (default "{label} elegido"). */
  selected?: string;
}

export interface FuseBloomItem {
  id: string;
  label: string;
  sublabel?: string;
  /** Picture of the avatar, or the whole tile in the 'stack' layout. */
  image?: string;
  /** Letters of the avatar when there is no image. */
  initials?: string;
  /** Material Symbols name (needs its font) or an inline <svg> string. */
  icon?: string;
  /** 'warn' paints the sublabel (and the header, while any item has it) with the warning colour. */
  tone?: 'default' | 'warn';
  removable?: boolean;
  /** What the item adds to {count} (a list of 12 people: 12; default 1). */
  count?: number;
  /** Background of the avatar (default a neutral surface). */
  color?: string;
}

export interface FuseBloomAction {
  id: string;
  label: string;
  /** Material Symbols name or an inline <svg> string. With it, the label gives way when the row does not fit. */
  icon?: string;
}

export interface FuseButtonOptions {
  /** 'fuse' (default): two buttons that fuse on confirm. 'split': one button that divides into two choices. 'bloom': one button the content is born from. */
  mode?: 'fuse' | 'split' | 'bloom';
  labels?: FuseButtonLabels;
  /** Runs on confirm. A promise keeps the spinner until it settles; rejecting (or returning false) shows the error. */
  onConfirm?: (detail: FuseConfirmDetail) => unknown;
  onCancel?: () => void;
  onStateChange?: (state: FuseButtonState) => void;
  /** ms in success before splitting again (default 1800; 0 = stays until reset()). */
  resetAfter?: number;
  /** px between the pills (default 8). */
  gap?: number;
  /** px (default 44). */
  height?: number;
  /** 'danger' paints the confirming pill with the error colour (default: neutral in fuse, danger in split). */
  tone?: 'neutral' | 'danger';
  /** Where the narrower states sit in the footprint (default: center in fuse, end in split). */
  align?: 'start' | 'center' | 'end';
  surfaceColor?: string;
  primaryColor?: string;
  textColor?: string;
  primaryTextColor?: string;
  successColor?: string;
  /** Blur of the goo in px (default 7; 0 = no goo). */
  gooStrength?: number;
  /** Duration of a fuse or a split in ms (default 650). */
  duration?: number;
  disabled?: boolean;
  /** bloom: what comes out of the button. */
  items?: FuseBloomItem[];
  /** bloom: 'list' (pills, default), 'grid' (pills in columns) or 'stack' (photos fanned out). */
  layout?: 'list' | 'grid' | 'stack';
  /** bloom: 'click' (first activation opens, the next confirms) or 'hold' (previews while pressed). */
  trigger?: 'click' | 'hold';
  /** bloom: where the panel prefers to open. It flips when the other side has the room. */
  side?: 'top' | 'bottom' | 'auto';
  /** bloom: columns of pills (default 1 in list, 2 in grid; a list that does not fit takes more). */
  columns?: number;
  /** bloom: buttons beside the main one. */
  secondary?: FuseBloomAction[];
  /** bloom: a round close button buds off the row while open (default true). */
  closeButton?: boolean;
  /** bloom: Material Symbols name or an inline <svg> string for the main pill. */
  icon?: string;
  /** bloom: choosing an item fires onSelect. */
  selectable?: boolean;
  /** bloom: choosing closes the panel (default true). */
  closeOnSelect?: boolean;
  onSelect?: (item: FuseBloomItem) => void;
  onRemove?: (item: FuseBloomItem, items: FuseBloomItem[]) => void;
  onSecondary?: (id: string) => void;
  /** bloom: background of the panel (default --mk-surface-3). */
  panelColor?: string;
  /** bloom: background of the pills (default --mk-surface-1). */
  itemColor?: string;
  /** bloom: colour of the warnings (default --mk-error). */
  warnColor?: string;
}

export interface FuseButtonInstance extends Instance {
  /** Run the confirm flow (as a click on the confirming button); resolves true on success. */
  confirm(): Promise<boolean>;
  /** split: open the two choices. bloom: open the panel. */
  open(): void;
  /** Back to the first state (split: closes; after success or error: splits again). */
  cancel(): void;
  reset(): void;
  setDisabled(disabled: boolean): void;
  readonly state: FuseButtonState;
  /** bloom: replace the items (the ones that stay keep their place and travel). */
  setItems(items: FuseBloomItem[]): void;
  /** bloom: remove an item by id, as its remove button does. */
  remove(id: string): void;
  /** bloom, while loading: 0 to 1, fills the pill and writes {percent} in labels.loading. */
  setProgress(value: number): void;
  readonly items: FuseBloomItem[];
}

export interface FuseConfirmDetail {
  /** Keep the spinner until `promise` settles; a rejection shows the error. */
  waitUntil(promise: unknown): void;
  /** bloom: report the progress (0 to 1). Elsewhere it does nothing. */
  progress(value: number): void;
}

type Role = 'surface' | 'trigger' | 'primary' | 'success' | 'error';
type Content = { text: string; icon?: 'spinner' | 'check' | 'cross' };
type Layout = 'pair' | 'single-a' | 'single-b';
interface Span {
  l: number;
  r: number;
  h: number;
}

const FUSE_LABELS = { primary: 'Confirmar', secondary: 'Cancelar', confirm: 'Confirmar', loading: 'Procesando', success: 'Hecho', error: 'No se pudo' };
const SPLIT_LABELS = { primary: 'Eliminar', secondary: 'Cancelar', confirm: 'Sí, eliminar', loading: 'Eliminando', success: 'Eliminado', error: 'No se pudo eliminar' };

export function createFuseButton(root: HTMLElement | null, options: FuseButtonOptions = {}): FuseButtonInstance {
  if (!root) {
    warnOnce('fuse-button: missing root');
    return inert({ confirm: async () => false, open() {}, cancel() {}, reset() {}, setDisabled() {}, state: 'idle', setItems() {}, remove() {}, setProgress() {}, items: [] });
  }
  if (options.mode === 'bloom') return createBloomButton(root, options);
  registerMotion();
  const scope = createScope();
  const split = options.mode === 'split';
  const tone = options.tone ?? (split ? 'danger' : 'neutral');
  const D = Math.max(0.2, finite(options.duration, 650) / 1000);
  const resetAfter = Math.max(0, finite(options.resetAfter, 1800));

  // Buttons already in the markup (a no-JS fallback) give their labels and step aside until destroy().
  const fallback = [...root.querySelectorAll<HTMLButtonElement>('button:not([data-mk-fuse-part])')];
  const given: Record<string, string> = {};
  const order = split ? ['primary', 'secondary', 'confirm'] : fallback.length > 1 ? ['secondary', 'primary'] : ['primary'];
  fallback.forEach((button, i) => {
    const key = button.dataset.mkFuse ?? order[i];
    const text = button.textContent?.trim();
    if (key && text) given[key] = text;
  });
  const labels = { ...(split ? SPLIT_LABELS : FUSE_LABELS), ...given, ...options.labels };
  const prompt = labels.prompt ?? `¿${labels.primary}? ${labels.secondary} o ${labels.confirm}`;
  const original = [...root.childNodes];
  for (const node of original) node.remove();
  scope.add(() => root.replaceChildren(...original));

  // Inline styles the engine owns: each one put back as it was.
  const setStyle = (name: string, value: string) => {
    const before = root.style.getPropertyValue(name);
    root.style.setProperty(name, value);
    scope.add(() => {
      if (before) root.style.setProperty(name, before);
      else root.style.removeProperty(name);
      if (root.getAttribute('style') === '') root.removeAttribute('style');
    });
  };
  for (const [key, name] of Object.entries(VARS) as Array<[keyof typeof VARS, string]>) {
    const value = options[key];
    if (typeof value === 'string' && value.trim()) setStyle(name, value.trim());
  }
  if (Number.isFinite(options.gap)) setStyle('--mk-fuse-gap', `${options.gap}px`);
  if (Number.isFinite(options.height)) setStyle('--mk-fuse-height', `${options.height}px`);
  // A name on the root (aria-label="Eliminar propuesta.pdf") names the pair as a group.
  if (!root.hasAttribute('role') && (root.hasAttribute('aria-label') || root.hasAttribute('aria-labelledby'))) scope.attr(root, 'role', 'group');
  scope.attr(root, 'data-mk-mode', split ? 'split' : 'fuse');
  scope.attr(root, 'data-mk-tone', tone);

  // ── Parts ──────────────────────────────────────────────────────────────────
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, data: string, value = '') => {
    const element = document.createElement(tag);
    element.setAttribute(`data-mk-fuse-${data}`, value);
    return element;
  };
  const layer = make('span', 'layer');
  layer.setAttribute('aria-hidden', 'true');
  const blobA = make('span', 'blob', 'a');
  const blobB = make('span', 'blob', 'b');
  layer.append(blobA, blobB);
  const buttonA = make('button', 'part', 'a');
  const buttonB = make('button', 'part', 'b');
  for (const button of [buttonA, buttonB]) {
    button.type = 'button';
    button.append(make('span', 'content'));
  }
  const status = make('span', 'status');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const measure = make('span', 'measure');
  measure.setAttribute('aria-hidden', 'true');
  root.append(layer, buttonA, buttonB, measure, status);
  const goo = createGoo(root, layer, { strength: Math.max(0, finite(options.gooStrength, 7)), margin: 32 });

  const html = (content: Content) => {
    const icon = content.icon ? `<svg viewBox="0 0 24 24" aria-hidden="true" data-mk-fuse-icon>${ICONS[content.icon]}</svg>` : '';
    const text = document.createElement('span');
    text.dataset.mkFuseText = '';
    text.textContent = content.text;
    return icon + text.outerHTML;
  };

  // ── What each state shows ──────────────────────────────────────────────────
  const contents: Record<string, Content> = {
    trigger: { text: labels.primary },
    secondary: { text: labels.secondary },
    main: { text: split ? labels.confirm : labels.primary },
    loading: { text: labels.loading, icon: 'spinner' },
    success: { text: labels.success, icon: 'check' },
    error: { text: labels.error, icon: 'cross' },
  };
  const layoutOf = (state: FuseButtonState): Layout =>
    state === 'loading' || state === 'success' || state === 'error' ? 'single-b' : split && state === 'idle' ? 'single-a' : 'pair';
  const look = (state: FuseButtonState): { a: [Role, string]; b: [Role, string] } => {
    if (state === 'loading') return { a: ['primary', 'loading'], b: ['primary', 'loading'] };
    if (state === 'success') return { a: ['success', 'success'], b: ['success', 'success'] };
    if (state === 'error') return { a: ['error', 'error'], b: ['error', 'error'] };
    if (split && state === 'idle') return { a: ['trigger', 'trigger'], b: ['trigger', 'trigger'] };
    return { a: ['surface', 'secondary'], b: ['primary', 'main'] };
  };

  // Probes: the width of every content and the size tokens, measured by the browser (and watched: fonts, theme vars).
  const probes: Record<string, HTMLElement> = {};
  for (const [key, content] of Object.entries(contents)) {
    const probe = make('span', 'probe', key);
    probe.innerHTML = html(content);
    measure.append(probe);
    probes[key] = probe;
  }
  const heightProbe = make('span', 'probe', 'height');
  const gapProbe = make('span', 'probe', 'gap');
  measure.append(heightProbe, gapProbe);

  let H = 44;
  let W = 0;
  const widths: Record<string, number> = {};
  const boxes: Record<Layout, { a: Span; b: Span }> = { pair: { a: { l: 0, r: 0, h: 0 }, b: { l: 0, r: 0, h: 0 } }, 'single-a': { a: { l: 0, r: 0, h: 0 }, b: { l: 0, r: 0, h: 0 } }, 'single-b': { a: { l: 0, r: 0, h: 0 }, b: { l: 0, r: 0, h: 0 } } };
  const computeLayout = () => {
    H = heightProbe.offsetHeight || 44;
    const gap = gapProbe.offsetWidth;
    for (const key of Object.keys(contents)) widths[key] = Math.max(H, Math.ceil(probes[key]!.offsetWidth));
    const wA = widths.secondary!;
    const wB = widths.main!;
    const pair = wA + gap + wB;
    const merged = Math.max(widths.loading!, widths.success!, widths.error!);
    const trigger = widths.trigger!;
    W = Math.max(pair, merged, split ? trigger : 0);
    const rtl = getComputedStyle(root).direction === 'rtl';
    const align = options.align ?? (split ? 'end' : 'center');
    const side = rtl ? (align === 'start' ? 'end' : align === 'end' ? 'start' : align) : align;
    const anchor = (w: number) => (side === 'start' ? 0 : side === 'end' ? W - w : (W - w) / 2);
    const span = (l: number, w: number): Span => (rtl ? { l: W - l - w, r: W - l, h: H } : { l, r: l + w, h: H });
    const x = anchor(pair);
    boxes.pair = { a: span(x, wA), b: span(x + wA + gap, wB) };
    const single = span(anchor(trigger), trigger);
    boxes['single-a'] = { a: single, b: { ...single } };
    const result = span(anchor(merged), merged);
    boxes['single-b'] = { a: { ...result }, b: result };
    setStyle('width', `${W}px`);
  };

  // ── Live shapes (the timelines tween these; draw() paints blobs and buttons) ──
  const a: Span = { l: 0, r: 0, h: 0 };
  const b: Span = { l: 0, r: 0, h: 0 };
  const draw = () => {
    gsap.set(blobA, { x: a.l, y: (H - a.h) / 2, width: Math.max(0, a.r - a.l), height: Math.max(0, a.h) });
    gsap.set(blobB, { x: b.l, y: (H - b.h) / 2, width: Math.max(0, b.r - b.l), height: Math.max(0, b.h) });
    gsap.set(buttonA, { x: a.l, width: Math.max(0, a.r - a.l) });
    gsap.set(buttonB, { x: b.l, width: Math.max(0, b.r - b.l) });
  };

  let state: FuseButtonState = 'idle';
  let disabled = Boolean(options.disabled);
  let move: gsap.core.Timeline | null = null;
  /** The goo's cool-down (kept apart from the state timers, which actions clear). */
  let cool: gsap.core.Tween | null = null;
  const timers = new Set<gsap.core.Tween>();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  const later = (seconds: number, fn: () => void) => {
    const call = gsap.delayedCall(seconds, () => {
      timers.delete(call);
      fn();
    });
    timers.add(call);
    return call;
  };
  /** Waits in progress: a killed timer never fires, so clearing wakes them. */
  const waiting = new Set<() => void>();
  const pause = (seconds: number) =>
    new Promise<void>((resolve) => {
      waiting.add(resolve);
      later(seconds, () => {
        waiting.delete(resolve);
        resolve();
      });
    });
  const clearTimers = () => {
    for (const call of timers) call.kill();
    timers.clear();
    for (const resolve of waiting) resolve();
    waiting.clear();
  };
  scope.add(() => {
    move?.kill();
    cool?.kill();
    clearTimers();
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf([blobA, blobB, buttonA, buttonB, root]);
    for (const button of [buttonA, buttonB]) gsap.killTweensOf(button.firstElementChild);
    goo.destroy();
  });

  /** Swap a button's content: the old one blurs away, the new one pops in (after `delay` s). */
  const setContent = (button: HTMLButtonElement, content: Content, delay: number, instant: boolean) => {
    const holder = button.firstElementChild as HTMLElement;
    const next = html(content);
    const key = `${content.icon ?? ''}|${content.text}`;
    gsap.killTweensOf(holder);
    if (holder.dataset.mkKey === key) {
      if (!instant) keep(gsap.to(holder, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.25, ease: EASE.pop, clearProps: 'opacity,transform,filter' }));
      return;
    }
    holder.dataset.mkKey = key;
    if (instant || reduced()) {
      holder.innerHTML = next;
      gsap.set(holder, { clearProps: 'opacity,transform,filter' });
      return;
    }
    const timeline = gsap.timeline();
    timeline
      .to(holder, { opacity: 0, scale: 0.9, filter: 'blur(6px)', duration: 0.14, ease: 'power2.in' })
      .call(() => {
        holder.innerHTML = next;
        const draw = holder.querySelector<SVGPathElement>('[data-mk-fuse-draw]');
        if (draw) {
          const length = 24;
          gsap.fromTo(draw, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 0.35, delay: 0.08, ease: 'power2.out' });
        }
      })
      .fromTo(holder, { opacity: 0, scale: 0.86, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.3, ease: EASE.pop, clearProps: 'opacity,transform,filter' }, Math.max(0.14, delay));
    keep(timeline);
  };

  const shown = (layout: Layout) => ({ a: layout !== 'single-b', b: layout !== 'single-a' });
  const describeButtons = () => {
    const busy = state === 'loading';
    const done = state === 'success' || state === 'error';
    scope.attr(buttonB, 'aria-busy', busy ? 'true' : null);
    scope.attr(buttonB, 'aria-disabled', busy || done ? 'true' : null);
    for (const button of [buttonA, buttonB]) button.disabled = disabled;
    scope.attr(root, 'data-mk-disabled', disabled ? '' : null);
  };
  const announce = (text: string) => {
    status.textContent = '';
    // A fresh node is announced even when the text repeats.
    later(0.05, () => {
      status.textContent = text;
    });
  };

  // ── Geometry: the fuse, the split and the plain morph ─────────────────────
  const settleTo = (layout: Layout) => {
    move?.kill();
    move = null;
    Object.assign(a, boxes[layout].a);
    Object.assign(b, boxes[layout].b);
    gsap.set([blobA, blobB], { scaleX: 1, scaleY: 1 });
    draw();
  };

  const animate = (from: Layout, to: Layout) => {
    const target = boxes[to];
    move?.kill();
    cool?.kill();
    if (reduced()) {
      goo.off();
      settleTo(to);
      return;
    }
    const timeline = gsap.timeline({ onUpdate: draw });
    move = timeline;
    const merging = from === 'pair' && to !== 'pair';
    const dividing = from !== 'pair' && to === 'pair';
    const both = [blobA, blobB];
    if (merging) {
      goo.warm(0.12);
      const meet = (target.b.l + target.b.r) / 2;
      timeline
        // The inner edges reach for each other (a bridge forms under the goo)…
        .to(a, { r: meet + 2, duration: D * 0.32, ease: 'power2.in' }, 0)
        .to(b, { l: meet - 2, duration: D * 0.32, ease: 'power2.in' }, 0)
        // …the outer edges catch up and overshoot a little…
        .to(a, { l: target.a.l, duration: D * 0.62, ease: EASE.swatch }, D * 0.1)
        .to(b, { r: target.b.r, duration: D * 0.62, ease: EASE.swatch }, D * 0.1)
        // …and both fill the merged pill.
        .to(a, { r: target.a.r, duration: D * 0.45, ease: 'power2.out' }, D * 0.32)
        .to(b, { l: target.b.l, duration: D * 0.45, ease: 'power2.out' }, D * 0.32)
        .to([a, b], { h: H * 0.88, duration: D * 0.2, ease: 'power2.out' }, D * 0.12)
        .to([a, b], { h: H, duration: D * 0.9, ease: ELASTIC }, D * 0.34)
        .to(both, { scaleX: 1.05, scaleY: 0.9, duration: D * 0.12, ease: 'power2.out' }, D * 0.3)
        .to(both, { scaleX: 1, scaleY: 1, duration: D * 1.1, ease: 'elastic.out(1, 0.38)' }, D * 0.42);
      cool = gsap.delayedCall(D * 1.05, () => {
        goo.cool(0, 0.2);
      });
    } else if (dividing) {
      goo.warm(0.08);
      const push = Math.min(10, H * 0.22);
      const part = Math.max(5, goo.strength * 1.1);
      timeline
        // The cell stretches: the outer edges push out first…
        .to(a, { l: target.a.l - push, duration: D * 0.42, ease: 'power3.out' }, 0)
        .to(b, { r: target.b.r + push, duration: D * 0.42, ease: 'power3.out' }, 0)
        .to(a, { l: target.a.l, duration: D * 0.7, ease: ELASTIC }, D * 0.42)
        .to(b, { r: target.b.r, duration: D * 0.7, ease: ELASTIC }, D * 0.42)
        // …the middle pinches into a neck, which overshoots and snaps…
        .to(a, { r: target.a.r - part, duration: D * 0.42, ease: 'power2.inOut' }, D * 0.12)
        .to(b, { l: target.b.l + part, duration: D * 0.42, ease: 'power2.inOut' }, D * 0.12)
        .to(a, { r: target.a.r, duration: D * 0.6, ease: ELASTIC }, D * 0.54)
        .to(b, { l: target.b.l, duration: D * 0.6, ease: ELASTIC }, D * 0.54)
        // …and the two round up.
        .to([a, b], { h: H * 0.84, duration: D * 0.26, ease: 'power2.out' }, D * 0.06)
        .to([a, b], { h: H, duration: D * 0.9, ease: ELASTIC }, D * 0.32);
      // The goo cools while the neck is apart, so the pills rest sharp and separate.
      cool = gsap.delayedCall(D * 0.46, () => {
        goo.cool(0, D * 0.22);
      });
    } else {
      goo.off();
      timeline
        .to(a, { l: target.a.l, r: target.a.r, duration: D * 0.7, ease: EASE.swatch }, 0)
        .to(b, { l: target.b.l, r: target.b.r, duration: D * 0.7, ease: EASE.swatch }, 0)
        .to(both, { scaleX: 1.04, scaleY: 0.9, duration: D * 0.14, ease: 'power2.out' }, 0)
        .to(both, { scaleX: 1, scaleY: 1, duration: D * 1.1, ease: 'elastic.out(1, 0.4)' }, D * 0.14);
    }
    const ends = shown(to);
    timeline.eventCallback('onComplete', () => {
      move = null;
      buttonA.hidden = !ends.a;
      buttonB.hidden = !ends.b;
    });
  };

  // ── State changes ──────────────────────────────────────────────────────────
  let layout: Layout = layoutOf('idle');
  /** Move to `next`. `focus`: put focus on the resulting button (when the action came from here). */
  const go = (next: FuseButtonState, { focus = false, instant = false } = {}) => {
    if (scope.disposed) return;
    const fromLayout = layout;
    const toLayout = layoutOf(next);
    state = next;
    layout = toLayout;
    scope.attr(root, 'data-mk-state', next);
    const parts = look(next);
    blobA.dataset.mkRole = parts.a[0];
    blobB.dataset.mkRole = parts.b[0];
    buttonA.dataset.mkRole = parts.a[0];
    buttonB.dataset.mkRole = parts.b[0];
    const ends = shown(toLayout);
    // A button that is going away leaves the tab order now; one that arrives is there at once.
    if (ends.a) buttonA.hidden = false;
    if (ends.b) buttonB.hidden = false;
    scope.attr(buttonA, 'aria-hidden', ends.a ? null : 'true');
    scope.attr(buttonB, 'aria-hidden', ends.b ? null : 'true');
    buttonA.tabIndex = ends.a ? 0 : -1;
    buttonB.tabIndex = ends.b ? 0 : -1;
    describeButtons();
    const appearing = fromLayout !== toLayout;
    const delay = appearing ? D * (toLayout === 'pair' ? 0.42 : 0.5) : 0.1;
    setContent(buttonA, contents[parts.a[1]]!, delay, instant);
    setContent(buttonB, contents[parts.b[1]]!, delay + (toLayout === 'pair' ? 0.05 : 0), instant);
    // Focus: a focused button that stays keeps it (Cancelar after opening, the merged pill after confirming);
    // one that goes away hands it to the result. A click here also focuses the result (Safari does not focus buttons).
    const active = document.activeElement;
    const inside = active === buttonA || active === buttonB;
    const stays = (active === buttonA && ends.a) || (active === buttonB && ends.b);
    const result = toLayout === 'single-a' ? buttonA : toLayout === 'single-b' ? buttonB : next === 'open' ? buttonA : buttonB;
    if ((inside && !stays) || (focus && !inside)) result.focus({ preventScroll: true });
    if (instant) {
      buttonA.hidden = !ends.a;
      buttonB.hidden = !ends.b;
      settleTo(toLayout);
    } else if (fromLayout !== toLayout) animate(fromLayout, toLayout);
    else if (next === 'success' && !reduced()) {
      // The result lands: the merged pill pops.
      keep(gsap.timeline().to([blobA, blobB], { scaleX: 1.06, scaleY: 1.12, duration: 0.12, ease: 'power2.out' }).to([blobA, blobB], { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)' }));
    }
    options.onStateChange?.(next);
    root.dispatchEvent(new CustomEvent('mk:state', { bubbles: true, detail: { state: next } }));
  };

  let run = 0;
  const confirm = async (fromUser = false): Promise<boolean> => {
    if (disabled || state === 'loading' || state === 'success' || scope.disposed) return false;
    const waits: unknown[] = [];
    const detail: FuseConfirmDetail = { waitUntil: (promise) => waits.push(promise), progress() {} };
    if (!root.dispatchEvent(new CustomEvent('mk:confirm', { bubbles: true, cancelable: true, detail }))) return false;
    const token = ++run;
    clearTimers();
    go('loading', { focus: fromUser });
    announce(labels.loading);
    let ok = true;
    try {
      const result = options.onConfirm?.(detail);
      if (isPromise(result)) waits.push(result);
      else if (result === false) ok = false;
      const settled = await Promise.all(waits.map((wait) => Promise.resolve(wait)));
      if (settled.some((value) => value === false)) ok = false;
    } catch {
      ok = false;
    }
    // The fuse lands before the result shows.
    await pause(reduced() ? 0 : D * 0.7);
    if (scope.disposed || token !== run) return false;
    if (ok) {
      go('success');
      announce(labels.success);
      if (!reduced()) keep(burst(buttonB, { count: 8, distance: Math.max(28, H * 0.9), size: 6, colors: ['var(--mk-fuse-success)'], ring: false }));
      if (resetAfter > 0) later(resetAfter / 1000, () => go('idle'));
    } else {
      go('error');
      announce(labels.error);
      keep(shake(root, 5));
      later(1.2, () => go(split ? 'open' : 'idle'));
    }
    return ok;
  };

  const open = (fromUser = false) => {
    if (!split || disabled || state !== 'idle') return;
    clearTimers();
    go('open', { focus: fromUser });
    announce(prompt);
  };

  const cancel = (fromUser = false) => {
    if (state === 'loading') return;
    if (split && state === 'idle') return;
    clearTimers();
    run++;
    if (split && state === 'open') {
      options.onCancel?.();
      root.dispatchEvent(new CustomEvent('mk:cancel', { bubbles: true }));
    }
    if (state !== 'idle') go('idle', { focus: fromUser });
  };

  // ── Events ─────────────────────────────────────────────────────────────────
  scope.on(buttonA, 'click', () => {
    if (disabled) return;
    press(buttonA);
    if (split && state === 'idle') open(true);
    else if (state === 'open' || (!split && state === 'idle')) {
      if (!split) {
        // fuse: Cancelar is a plain button; its blob gives a small squeeze.
        options.onCancel?.();
        root.dispatchEvent(new CustomEvent('mk:cancel', { bubbles: true }));
        if (!reduced()) keep(gsap.fromTo(blobA, { scaleX: 0.95, scaleY: 0.88 }, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' }));
      } else cancel(true);
    }
  });
  scope.on(buttonB, 'click', () => {
    if (disabled || buttonB.getAttribute('aria-disabled') === 'true') return;
    press(buttonB);
    if (state === 'idle' || state === 'open' || state === 'error') void confirm(true);
  });
  scope.on(root, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === 'Escape' && split && state === 'open') {
      event.preventDefault();
      cancel(true);
    } else if ((key === 'ArrowLeft' || key === 'ArrowRight') && layout === 'pair') {
      // The two choices are one control: arrows move between them.
      const to = key === 'ArrowRight' ? buttonB : buttonA;
      if (document.activeElement !== to) {
        event.preventDefault();
        to.focus();
      }
    }
  });
  scope.on(document, 'pointerdown', (event) => {
    if (split && state === 'open' && !root.contains(event.target as Node)) cancel(false);
  });

  // ── Start ──────────────────────────────────────────────────────────────────
  computeLayout();
  go('idle', { instant: true });
  // Fonts, theme tokens and the size variables change the probes: the footprint follows.
  if (typeof ResizeObserver === 'function') {
    let first = true;
    const watcher = scope.observe(new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      computeLayout();
      if (move?.isActive()) move.eventCallback('onComplete', () => settleTo(layout));
      else settleTo(layout);
    }));
    for (const probe of measure.children) watcher.observe(probe);
  }
  scope.attr(root, 'data-mk-ready', '');

  return {
    confirm: () => confirm(false),
    open: () => open(false),
    cancel: () => cancel(false),
    reset() {
      if (state === 'loading') run++;
      clearTimers();
      if (state !== 'idle') go('idle');
    },
    setDisabled(next) {
      disabled = next;
      describeButtons();
    },
    get state() {
      return state;
    },
    setItems() {},
    remove() {},
    setProgress() {},
    items: [],
    destroy: () => scope.dispose(),
  };
}
