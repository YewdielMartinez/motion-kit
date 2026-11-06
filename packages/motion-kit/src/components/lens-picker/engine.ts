import { gsap, EASE, registerMotion } from '../../core/gsap';
import { entrances, reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { blurIn, press, shake } from '../../motion/micro';

/*
 * LensPicker: options printed on the bevel of a lens ring. The ring is one rigid
 * body: a cone turned 44° about the vertical axis, spinning about its own axis
 * through a real CSS perspective. The chosen option sits square to the camera,
 * upright and sharp (the transform is the identity there); every other one
 * travels the same rotation, so it bends along the ellipse, rolls with the curve,
 * turns away and recedes in depth, all from one rotate3d and not from a tilted
 * list. Focus falls with distance from the mark (blur, opacity and scale per
 * option, written every frame), so turning it racks focus. The tick scale is the
 * same cone projected in JS onto one SVG, so it moves with the ring.
 *
 * Motion: EASE.swatch for a selection, EASE.sheet for a throw (its starting
 * slope matches the release speed), EASE.swatchLight for long trips, EASE.click
 * for the mark's tick, press on a chosen option, shake on a disabled one and the
 * kit's blur (16 px) on the preview. Every move is a tween on a plain object, so
 * any input retargets it from where the ring is. Semantics follow wheel-picker:
 * a listbox with aria-activedescendant and a hidden input for forms.
 */

export interface LensPickerOption {
  value: string;
  label: string;
  /** Small text after the name, such as a year or an aperture. */
  meta?: string;
  /** Small text before the name (default: the position, 01, 02…; '' hides it). */
  index?: string;
  /** Picture for the preview. */
  image?: string;
  alt?: string;
  disabled?: boolean;
}
export type LensPickerEntry = string | LensPickerOption;
export type LensPickerSide = 'left' | 'right';

export interface LensPickerOptions {
  options?: LensPickerEntry[];
  /** Selected value. */
  value?: string;
  /** Selected value at the start when `value` is not given. */
  defaultValue?: string;
  /** Form name of the hidden input. */
  name?: string;
  /** Accessible name of the listbox (default 'Seleccionar'). */
  label?: string;
  /** Side the ring sits on; the preview takes the other (default 'left'). */
  side?: LensPickerSide;
  /** Radius of the ring in px (default: worked out from the height). */
  radius?: number;
  /** Degrees between two options (default 17). */
  spread?: number;
  /** Options in view on each side of the selected one (default 3). */
  visible?: number;
  /** Blur in px at the ends of the arc (default 5; 0 = none). */
  blur?: number;
  /** How much opacity falls with distance, 0 to 1 (default .85). */
  fade?: number;
  /** Tick scale and index mark (default true). */
  ticks?: boolean;
  /** The ends meet (default false). */
  loop?: boolean;
  disabled?: boolean;
  color?: string;
  metaColor?: string;
  tickColor?: string;
  markColor?: string;
  lineColor?: string;
  /** Every time the option at the mark changes, also mid-drag. */
  onInput?: (value: string) => void;
  /** When the selection is decided (on release, click or key). */
  onChange?: (value: string) => void;
}

export type LensPickerUpdate = Pick<LensPickerOptions, 'name' | 'label' | 'side' | 'radius' | 'spread' | 'visible' | 'blur' | 'fade' | 'ticks' | 'loop' | 'disabled' | 'color' | 'metaColor' | 'tickColor' | 'markColor' | 'lineColor'>;

export interface LensPickerInstance extends Instance {
  /** Choose an option (animated); `notify` calls the callbacks and fires the events. */
  setValue(value: string, notify?: boolean): void;
  /** Replace the options, keeping the selection if it is still there. */
  setOptions(options: LensPickerEntry[], notify?: boolean): void;
  /** Change presentation options without rebuilding or replaying the entrance. */
  update(options: Partial<LensPickerUpdate>): void;
  readonly value: string;
  readonly index: number;
}

/** How far the ring's plane turns about the vertical axis: 0 is a flat disc, 90° a drum. */
const TILT = (44 * Math.PI) / 180;
const SIN = Math.sin(TILT), COS = Math.cos(TILT);
/** Never past the side of the ring: beyond this an option would face backwards. */
const RIM = (100 * Math.PI) / 180;
/** Divisions of the scale between two options. */
const DIVISIONS = 10;
/** Places on the cone, in px along its slope, measured from where the options start. */
const RAIL = -38, MINOR = -33, MIDDLE = -29, MAJOR = -23;
/** Wheel distance that turns the ring by one option (one notch of a mouse). */
const WHEEL_STEP = 100;
/** Seconds of speed a throw carries on after the release. */
const THROW = 0.24;
const COLORS = [['color', '--mk-lens-color'], ['metaColor', '--mk-lens-meta'], ['tickColor', '--mk-lens-tick'], ['markColor', '--mk-lens-mark'], ['lineColor', '--mk-lens-line']] as const;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const mod = (value: number, size: number) => ((value % size) + size) % size;
const smooth = (value: number) => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };

/** Depth of field at `distance` options from the mark, sharp at 0 and gone at `reach`. */
export function focusAt(distance: number, reach: number, blur = 5, fade = 0.85) {
  const abs = Math.abs(distance);
  // Falls quickly past the first neighbour, then eases out, like the blur circle of a lens.
  const fall = 1 - 1 / (1 + 1.6 * Math.pow(abs, 1.6));
  return {
    opacity: (1 - fade * fall) * smooth((reach - abs) / 0.9),
    blur: blur * Math.pow(Math.min(1, abs / reach), 1.6),
    scale: 1 - 0.24 * fall,
  };
}

function normalize(entries: LensPickerEntry[]) {
  const seen = new Set<string>();
  return entries.flatMap((entry) => {
    const row = typeof entry === 'string' ? { value: entry, label: entry } : entry;
    if (!row || typeof row !== 'object' || row.value == null) return [];
    const value = String(row.value);
    if (seen.has(value)) return [];
    seen.add(value);
    return [{ ...row, value, label: String(row.label ?? value), disabled: Boolean(row.disabled) }];
  });
}

function resolve(raw: LensPickerOptions) {
  return {
    side: raw.side === 'right' ? -1 : 1,
    radius: finite(raw.radius) ? clamp(raw.radius, 60, 4000) : 0,
    spread: finite(raw.spread) ? clamp(raw.spread, 4, 45) : 17,
    visible: finite(raw.visible) ? clamp(Math.round(raw.visible), 1, 8) : 3,
    blur: finite(raw.blur) ? clamp(raw.blur, 0, 24) : 5,
    fade: finite(raw.fade) ? clamp(raw.fade, 0, 1) : 0.85,
    ticks: raw.ticks !== false,
    loop: Boolean(raw.loop),
    disabled: Boolean(raw.disabled),
  };
}

let sequence = 0;
const SVG = 'http://www.w3.org/2000/svg';

export function createLensPicker(root: HTMLElement | null, options: LensPickerOptions = {}): LensPickerInstance {
  if (!root) {
    warnOnce('lens-picker: missing root');
    return inert<LensPickerInstance>({ setValue() {}, setOptions() {}, update() {}, value: '', index: -1 });
  }
  registerMotion();
  const scope = createScope(), uid = `mk-lens-${++sequence}`;
  let raw: LensPickerOptions = { ...options };
  let config = resolve(raw);
  let items = normalize(Array.isArray(options.options) ? options.options : []);

  scope.attr(root, 'style', root.getAttribute('style'));
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-lens-side', 'left');
  scope.attr(root, 'data-mk-disabled', null);
  scope.attr(root, 'data-mk-dragging', null);

  const title = document.createElement('span');
  title.id = `${uid}-label`;
  title.className = 'mk-sr-only';
  const ring = document.createElement('div');
  ring.dataset.mkLensRing = '';
  const scale = document.createElementNS(SVG, 'svg');
  scale.setAttribute('data-mk-lens-scale', '');
  scale.setAttribute('aria-hidden', 'true');
  const defs = document.createElementNS(SVG, 'defs');
  const gradient = document.createElementNS(SVG, 'linearGradient');
  gradient.id = `${uid}-fall`;
  gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
  gradient.setAttribute('x1', '0');
  gradient.setAttribute('x2', '0');
  gradient.setAttribute('y1', '0');
  for (const [offset, opacity] of [[0, 0], [0.16, 0.12], [0.36, 0.5], [0.5, 1], [0.64, 0.5], [0.84, 0.12], [1, 0]] as const) {
    const stop = document.createElementNS(SVG, 'stop');
    stop.setAttribute('offset', String(offset));
    stop.setAttribute('stop-opacity', String(opacity));
    gradient.append(stop);
  }
  defs.append(gradient);
  const path = (part: string) => {
    const element = document.createElementNS(SVG, 'path');
    element.setAttribute(`data-mk-lens-${part}`, '');
    element.setAttribute('fill', 'none');
    element.setAttribute('stroke', `url(#${gradient.id})`);
    return element;
  };
  const rail = path('rail'), minor = path('minor'), major = path('major');
  scale.append(defs, rail, minor, major);
  const viewport = document.createElement('div');
  viewport.dataset.mkLensViewport = '';
  viewport.setAttribute('role', 'listbox');
  viewport.setAttribute('aria-labelledby', title.id);
  viewport.setAttribute('aria-orientation', 'vertical');
  const mark = document.createElement('span');
  mark.dataset.mkLensMark = '';
  mark.setAttribute('aria-hidden', 'true');
  ring.append(scale, viewport, mark);
  const input = document.createElement('input');
  input.type = 'hidden';
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  root.prepend(title, ring);
  root.append(input, status);
  scope.add(() => { title.remove(); ring.remove(); input.remove(); status.remove(); });

  const slot = root.querySelector<HTMLElement>('[data-mk-lens-preview]');
  if (slot) scope.attr(slot, 'style', slot.getAttribute('style'));
  let frame: HTMLElement | null = null;
  const pool = new Map<string, HTMLImageElement>();

  const enabled = () => items.flatMap((item, index) => (item.disabled ? [] : [index]));
  const find = (value: string | undefined) => items.findIndex((item) => value !== undefined && item.value === String(value) && !item.disabled);
  let current = find(options.value ?? options.defaultValue);
  if (current < 0) current = enabled()[0] ?? -1;
  const valueOf = () => items[current]?.value ?? '';
  const initial = valueOf();
  let committed = initial;

  const state = { offset: Math.max(0, current), reveal: 1 };
  /** Everything the frame needs from the layout. */
  const lens = { step: 0, reach: 1, radius: 1, camera: 1, near: 0, deep: 0, anchor: 0, center: 0 };
  let nodes: HTMLElement[] = [];
  let heat: Array<{ value: number }> = [];
  let layers: Array<HTMLElement | null> = [];
  /** Preview layers in view, bottom to top: the bottom one stays opaque until one above is. */
  let stack: HTMLElement[] = [];
  let depth = 0;
  let hovered = -1;
  let glide: gsap.core.Animation | null = null;
  let intro: gsap.core.Tween | null = null;
  let kick: gsap.core.Tween | null = null;
  let drag: { id: number; y: number; start: number; moved: boolean; raw: number; samples: Array<[number, number]> } | null = null;
  let dragged = false;
  let aim: number | null = null;
  let settling: ReturnType<typeof setTimeout> | undefined;
  let typing: ReturnType<typeof setTimeout> | undefined;
  let prefix = '';
  let passed = Math.round(state.offset);
  let drawn = NaN;

  /** Signed distance from `at` to option `index`, the short way round when the ring loops. */
  const gap = (index: number, at: number) => {
    const distance = index - at;
    return config.loop && items.length ? mod(distance + items.length / 2, items.length) - items.length / 2 : distance;
  };
  const nearest = (at: number) => enabled().reduce((best, index) => (best < 0 || Math.abs(gap(index, at)) < Math.abs(gap(best, at)) ? index : best), -1);

  // A point of the cone, `along` px down its slope from where the options start,
  // turned `theta` round the axis, then through the same camera CSS uses.
  const project = (along: number, theta: number) => {
    const c = Math.cos(theta), s = Math.sin(theta);
    const x = (lens.near + along) * c + along * SIN * SIN * (1 - c) - lens.near;
    const y = (lens.radius + along * COS) * s;
    const z = lens.deep * (c - 1) - along * SIN * COS * (1 - c);
    const k = lens.camera / (lens.camera - z);
    return `${(lens.anchor + config.side * x * k).toFixed(1)} ${(lens.center + y * k).toFixed(1)}`;
  };

  const drawScale = () => {
    if (!config.ticks || !items.length || drawn === state.offset) return;
    drawn = state.offset;
    const division = lens.step / DIVISIONS, limit = Math.min(lens.reach * lens.step + lens.step, RIM), turned = state.offset * DIVISIONS;
    const first = Math.ceil(turned - limit / division), last = Math.floor(turned + limit / division);
    const end = (items.length - 1) * DIVISIONS;
    let fine = '', bold = '';
    for (let tick = first; tick <= last; tick++) {
      if (!config.loop && (tick < 0 || tick > end)) continue;
      const theta = (tick - turned) * division, place = mod(tick, DIVISIONS);
      const segment = `M${project(RAIL, theta)}L${project(place === 0 ? MAJOR : place === DIVISIONS / 2 ? MIDDLE : MINOR, theta)}`;
      if (place === 0) bold += segment;
      else fine += segment;
    }
    minor.setAttribute('d', fine);
    major.setAttribute('d', bold);
  };

  const tickMark = () => {
    if (!config.ticks || reduced()) return;
    kick?.kill();
    kick = gsap.fromTo(mark, { scaleX: 1.5, scaleY: 1.6 }, { scaleX: 1, scaleY: 1, duration: 0.34, ease: EASE.click, clearProps: 'transform' });
  };

  const paint = () => {
    const flat = reduced(), hide = 1 - state.reveal;
    nodes.forEach((node, index) => {
      const distance = gap(index, state.offset), abs = Math.abs(distance);
      if (abs >= lens.reach) {
        if (node.style.opacity !== '0') {
          node.style.opacity = '0'; node.style.filter = ''; node.style.pointerEvents = 'none';
          node.style.setProperty('--mk-lens-focus', '0');
        }
        return;
      }
      const theta = distance * lens.step, warm = heat[index]?.value ?? 0, focus = focusAt(abs, lens.reach, config.blur, config.fade);
      const opacity = (focus.opacity + (Math.min(1, focus.opacity + 0.4) - focus.opacity) * warm) * (items[index].disabled ? 0.45 : 1) * state.reveal;
      const blur = flat ? 0 : focus.blur * (1 - 0.75 * warm) + hide * 12;
      const size = focus.scale + 0.02 * warm;
      node.style.transform = `translate3d(${(-config.side * lens.near).toFixed(3)}px, 0, ${(-lens.deep).toFixed(3)}px) rotate3d(${(-config.side * SIN).toFixed(5)}, 0, ${COS.toFixed(5)}, ${(config.side * theta).toFixed(5)}rad) translate3d(${(config.side * lens.near).toFixed(3)}px, 0, ${lens.deep.toFixed(3)}px) scale(${size.toFixed(4)})`;
      node.style.opacity = opacity.toFixed(3);
      node.style.filter = blur > 0.04 ? `blur(${blur.toFixed(2)}px)` : '';
      node.style.pointerEvents = Math.abs(theta) > 1.35 || opacity < 0.02 ? 'none' : '';
      node.style.setProperty('--mk-lens-focus', clamp(1 - abs * 1.5, 0, 1).toFixed(3));
      // Room for the name as drawn: a smaller option may hold a longer one before it ellipsises.
      node.style.setProperty('--mk-lens-k', size.toFixed(3));
    });
    drawScale();
    const passing = Math.round(state.offset);
    if (passing !== passed) { passed = passing; tickMark(); }
  };

  const conceal = (layer: HTMLElement) => {
    gsap.killTweensOf(layer);
    layer.style.visibility = 'hidden';
    layer.style.opacity = '0';
    layer.style.filter = '';
    layer.style.transform = '';
    layer.style.zIndex = '';
  };
  const placeLayer = (next: HTMLElement | null) => {
    for (const layer of layers) if (layer && layer !== next) conceal(layer);
    if (next) {
      gsap.killTweensOf(next);
      next.style.visibility = 'visible';
      next.style.opacity = '1';
      next.style.filter = '';
      next.style.transform = '';
    }
    stack = next ? [next] : [];
  };
  /** Rack the preview to `next`. Whatever stops it, something opaque stays underneath. */
  const expose = (next: HTMLElement | null, animate: boolean) => {
    const top = stack.at(-1) ?? null;
    if (next === top) return;
    if (!animate || reduced()) { placeLayer(next); return; }
    const below = next ? stack.indexOf(next) : -1;
    if (next && below >= 0) {
      // Back to a layer still underneath: what covers it clears away.
      for (const layer of stack.splice(below + 1)) gsap.to(layer, { opacity: 0, filter: 'blur(16px)', duration: 0.4, ease: 'power2.out', overwrite: true, onComplete: () => conceal(layer) });
      gsap.to(next, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.5, ease: EASE.swatchLight, overwrite: true, clearProps: 'filter,transform' });
      return;
    }
    if (!next) {
      for (const layer of stack.splice(0)) gsap.to(layer, { opacity: 0, filter: 'blur(16px)', duration: 0.4, ease: 'power2.out', overwrite: true, onComplete: () => conceal(layer) });
      return;
    }
    if (top) gsap.to(top, { filter: 'blur(8px)', duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
    const from = next.style.visibility === 'visible' ? Number(gsap.getProperty(next, 'opacity')) : 0;
    stack.push(next);
    next.style.zIndex = String(++depth);
    next.style.visibility = 'visible';
    gsap.fromTo(next, { opacity: from, filter: 'blur(16px)', scale: 1.04 }, {
      opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.6, ease: EASE.swatchLight, overwrite: true, clearProps: 'filter,transform',
      onComplete: () => { const at = stack.indexOf(next); if (at > 0) stack.splice(0, at).forEach(conceal); },
    });
  };

  const sync = (animate = true) => {
    nodes.forEach((node, index) => node.setAttribute('aria-selected', String(index === current)));
    input.value = valueOf();
    if (current >= 0) viewport.setAttribute('aria-activedescendant', `${uid}-${current}`);
    else viewport.removeAttribute('aria-activedescendant');
    expose(layers[current] ?? null, animate);
  };
  const announce = (kind: 'input' | 'change') => {
    const value = valueOf(), option = items[current];
    if (kind === 'input') raw.onInput?.(value);
    else {
      raw.onChange?.(value);
      status.textContent = option ? [option.label, option.meta].filter(Boolean).join(', ') : '';
      committed = value;
    }
    input.dispatchEvent(new Event(kind, { bubbles: true }));
    root.dispatchEvent(new CustomEvent(`mk:${kind}`, { bubbles: true, detail: { value, index: current, option: option ? { ...option } : null } }));
  };

  const interrupt = () => { glide?.kill(); glide = null; };
  const glideTo = (to: number, duration?: number, ease?: string) => {
    interrupt();
    const distance = Math.abs(to - state.offset);
    if (reduced() || distance < 0.0005) { state.offset = to; paint(); return; }
    glide = gsap.to(state, {
      offset: to,
      duration: duration ?? Math.min(0.95, 0.5 + distance * 0.07),
      // Past a couple of options the swatch overshoot would land on the wrong neighbour.
      ease: ease ?? (distance > 2.4 ? EASE.swatchLight : EASE.swatch),
      onUpdate: paint,
      onComplete: () => { glide = null; },
    });
  };
  const nudge = (direction: number) => {
    if (reduced()) return;
    interrupt();
    glide = gsap.timeline({ onUpdate: paint, onComplete: () => { glide = null; } })
      .to(state, { offset: current + direction * 0.22, duration: 0.12, ease: 'power2.out' })
      .to(state, { offset: current, duration: 0.5, ease: EASE.swatch });
  };
  const select = (index: number, notify: boolean, animate = true, duration?: number, ease?: string) => {
    if (scope.disposed || index < 0 || index >= items.length || items[index].disabled) return;
    const before = valueOf();
    current = index;
    sync(animate);
    const to = state.offset + gap(index, state.offset);
    if (animate) glideTo(to, duration, ease);
    else { interrupt(); state.offset = to; paint(); }
    if (notify && valueOf() !== before) announce('input');
    if (notify && valueOf() !== committed) announce('change');
    else if (!notify) committed = valueOf();
  };
  /** The option at the mark while a hand is on the ring. */
  const follow = (at: number) => {
    const index = nearest(at);
    if (index < 0 || index === current) return;
    current = index;
    sync();
    announce('input');
  };
  const settleWheel = () => {
    aim = null;
    if (scope.disposed) return;
    select(current, true);
  };

  const buildPreview = () => {
    const pictures = items.some((item) => item.image);
    if (!slot && pictures && !frame) {
      frame = document.createElement('div');
      frame.dataset.mkLensPreview = '';
      root.insertBefore(frame, input);
    } else if (!slot && !pictures && frame) { frame.remove(); frame = null; }
    const host = slot ?? frame;
    const authored = new Map<string, HTMLElement>();
    if (slot) for (const child of slot.children) if ((child as HTMLElement).dataset.value !== undefined) authored.set((child as HTMLElement).dataset.value!, child as HTMLElement);
    const previous = layers;
    layers = items.map((item) => {
      const own = authored.get(item.value);
      if (own) {
        scope.attr(own, 'style', own.getAttribute('style'));
        scope.attr(own, 'data-mk-lens-layer', '');
        return own;
      }
      if (!item.image || !host) return null;
      let image = pool.get(item.image);
      if (!image) {
        image = document.createElement('img');
        image.dataset.mkLensLayer = '';
        image.decoding = 'async';
        image.draggable = false;
        image.src = item.image;
        // Stacked and decoded ahead, so the first look at it cannot flash.
        image.decode?.().catch(() => {});
        pool.set(item.image, image);
      }
      image.alt = item.alt ?? item.label;
      if (image.parentElement !== host) host.append(image);
      return image;
    });
    for (const [source, image] of pool) if (!layers.includes(image)) { gsap.killTweensOf(image); image.remove(); pool.delete(source); }
    for (const layer of previous) if (layer && !layers.includes(layer)) conceal(layer);
    stack = [];
    placeLayer(layers[current] ?? null);
  };

  const build = () => {
    gsap.killTweensOf(heat);
    gsap.killTweensOf(nodes.map((node) => node.firstElementChild));
    hovered = -1;
    viewport.replaceChildren();
    nodes = items.map((item, index) => {
      const node = document.createElement('div');
      node.id = `${uid}-${index}`;
      node.dataset.mkLensOption = String(index);
      node.setAttribute('role', 'option');
      node.setAttribute('aria-disabled', String(item.disabled));
      node.setAttribute('aria-posinset', String(index + 1));
      node.setAttribute('aria-setsize', String(items.length));
      node.setAttribute('aria-label', [item.label, item.meta].filter(Boolean).join(', '));
      const face = document.createElement('span');
      face.dataset.mkLensFace = '';
      const part = (name: string, text: string) => {
        const element = document.createElement('span');
        element.setAttribute(`data-mk-lens-${name}`, '');
        element.textContent = text;
        face.append(element);
        return element;
      };
      const number = item.index ?? String(index + 1).padStart(2, '0');
      part('index', number);
      part('text', item.label);
      part('meta', item.meta ?? '');
      part('line', '').style.setProperty('--mk-lens-fill', ((index + 1) / items.length).toFixed(4));
      node.append(face);
      viewport.append(node);
      return node;
    });
    heat = items.map(() => ({ value: 0 }));
    if (!items.length) {
      const empty = document.createElement('span');
      empty.dataset.mkLensEmpty = '';
      empty.textContent = 'Sin opciones';
      viewport.append(empty);
    }
    drawn = NaN;
    if (!items.length) { minor.setAttribute('d', ''); major.setAttribute('d', ''); }
    buildPreview();
    sync(false);
  };

  const layout = () => {
    const width = viewport.offsetWidth || 420, height = viewport.offsetHeight || 352;
    const step = (config.spread * Math.PI) / 180;
    // The option `visible` steps away lands near the end of the frame.
    const radius = config.radius || (height * 0.42) / Math.sin(Math.min(step * config.visible, 1.35));
    let reach = Math.min(config.visible + 0.85, RIM / step);
    if (config.loop && items.length) reach = Math.min(reach, items.length / 2);
    const inset = Math.round(clamp(width * 0.2, 64, 170));
    Object.assign(lens, {
      step, reach, radius,
      camera: Math.max(440, radius * 2.2),
      near: radius * COS,
      deep: radius * SIN,
      anchor: config.side > 0 ? inset : width - inset,
      center: Math.round(height / 2),
    });
    ring.style.setProperty('--mk-lens-x', `${inset}px`);
    ring.style.setProperty('--mk-lens-y', `${lens.center}px`);
    viewport.style.perspective = `${lens.camera.toFixed(0)}px`;
    viewport.style.perspectiveOrigin = `${lens.anchor}px ${lens.center}px`;
    gradient.setAttribute('y2', String(height));
    let line = '';
    const span = Math.min((reach + 1) * step, RIM);
    for (let i = 0; i <= 56; i++) line += `${i ? 'L' : 'M'}${project(RAIL, -span + (span * i) / 28)}`;
    rail.setAttribute('d', line);
    drawn = NaN;
    paint();
  };

  const present = () => {
    title.textContent = raw.label ?? root.getAttribute('aria-label') ?? 'Seleccionar';
    if (raw.name) input.name = raw.name;
    else input.removeAttribute('name');
    input.disabled = config.disabled;
    viewport.tabIndex = config.disabled ? -1 : 0;
    viewport.setAttribute('aria-disabled', String(config.disabled));
    root.setAttribute('data-mk-lens-side', config.side > 0 ? 'left' : 'right');
    root.toggleAttribute('data-mk-disabled', config.disabled);
    scale.toggleAttribute('hidden', !config.ticks);
    mark.hidden = !config.ticks;
    for (const [option, property] of COLORS) {
      if (raw[option]) root.style.setProperty(property, raw[option]!);
      else root.style.removeProperty(property);
    }
  };

  const warm = (index: number) => {
    if (index === hovered) return;
    const previous = heat[hovered];
    hovered = index;
    const next = heat[index];
    for (const [target, value] of [[previous, 0], [next, 1]] as const) {
      if (!target) continue;
      if (reduced()) { target.value = value; paint(); } else gsap.to(target, { value, duration: 0.28, ease: 'power2.out', overwrite: true, onUpdate: paint });
    }
  };

  scope.on(viewport, 'pointerover', (event) => {
    const pointer = event as PointerEvent;
    if (pointer.pointerType !== 'mouse' || drag || config.disabled) return;
    const node = (pointer.target as Element).closest<HTMLElement>('[data-mk-lens-option]');
    warm(node ? Number(node.dataset.mkLensOption) : -1);
  });
  scope.on(viewport, 'pointerleave', () => warm(-1));
  scope.on(viewport, 'pointerdown', (event) => {
    const pointer = event as PointerEvent;
    dragged = false;
    if (config.disabled || pointer.button !== 0 || !items.length) return;
    interrupt();
    if (aim !== null) { clearTimeout(settling); aim = null; select(current, true); interrupt(); }
    drag = { id: pointer.pointerId, y: pointer.clientY, start: state.offset, moved: false, raw: state.offset, samples: [] };
    viewport.focus({ preventScroll: true });
  });
  scope.on(window, 'pointermove', (event) => {
    const pointer = event as PointerEvent;
    if (!drag || pointer.pointerId !== drag.id) return;
    const delta = pointer.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(delta) <= 3) return;
      drag.moved = true;
      warm(-1);
      root.toggleAttribute('data-mk-dragging', true);
      try { viewport.setPointerCapture(pointer.pointerId); } catch { /* Synthetic events have no pointer capture. */ }
    }
    event.preventDefault();
    // The option under the pointer stays under it (the arc is steepest at the mark).
    const next = drag.start - delta / (lens.radius * lens.step);
    drag.raw = next;
    const last = items.length - 1;
    const over = config.loop ? 0 : next < 0 ? next : next > last ? next - last : 0;
    // Past the ends the ring resists: the further, the less it gives.
    state.offset = over ? (over < 0 ? 0 : last) + (over / (1 + Math.abs(over))) * 0.6 : next;
    const now = performance.now();
    drag.samples.push([now, next]);
    while (drag.samples.length > 2 && now - drag.samples[0][0] > 100) drag.samples.shift();
    paint();
    follow(state.offset);
  });
  const release = (event: Event) => {
    if (!drag || drag.id !== (event as PointerEvent).pointerId) return;
    const held = drag;
    drag = null;
    root.toggleAttribute('data-mk-dragging', false);
    if (!held.moved) return;
    dragged = true;
    const newest = held.samples.at(-1), oldest = held.samples[0], now = performance.now();
    const span = newest && oldest ? newest[0] - oldest[0] : 0;
    // A hand that stopped before letting go throws nothing.
    const speed = event.type === 'pointerup' && !reduced() && span > 12 && now - newest![0] < 80 ? ((newest![1] - oldest![1]) / span) * 1000 : 0;
    if (Math.abs(speed) < 1.2) { select(nearest(state.offset), true); return; }
    const last = items.length - 1, carried = state.offset + clamp(speed * THROW, -8, 8);
    const index = nearest(config.loop ? carried : clamp(carried, 0, last));
    const distance = Math.abs(gap(index, state.offset));
    select(index, true, true, clamp((distance / Math.abs(speed)) * 6.25, 0.45, 1.25), EASE.sheet);
  };
  scope.on(window, 'pointerup', release);
  scope.on(window, 'pointercancel', release);
  scope.on(viewport, 'lostpointercapture', release);
  scope.on(viewport, 'wheel', (event) => {
    const wheel = event as WheelEvent;
    if (config.disabled || !items.length || drag) return;
    const unit = wheel.deltaMode === 1 ? 33 : wheel.deltaMode === 2 ? WHEEL_STEP : 1;
    const from = aim ?? state.offset, moved = from + (wheel.deltaY * unit) / WHEEL_STEP;
    const next = config.loop ? moved : clamp(moved, 0, items.length - 1);
    // At an end the wheel goes back to the page.
    if (next === from) return;
    event.preventDefault();
    aim = next;
    glideTo(next, 0.36, EASE.sheet);
    follow(next);
    clearTimeout(settling);
    settling = setTimeout(settleWheel, 140);
  }, { passive: false });
  scope.on(viewport, 'click', (event) => {
    if (config.disabled) return;
    if (dragged) { dragged = false; return; }
    const node = (event.target as Element).closest<HTMLElement>('[data-mk-lens-option]');
    if (!node || !viewport.contains(node)) return;
    const index = Number(node.dataset.mkLensOption), face = node.firstElementChild;
    if (items[index]?.disabled) { shake(face); return; }
    clearTimeout(settling);
    aim = null;
    select(index, true);
    press(face);
  });
  scope.on(viewport, 'keydown', (event) => {
    if (config.disabled) return;
    const keyboard = event as KeyboardEvent, key = keyboard.key, choices = enabled(), at = choices.indexOf(current);
    if (!choices.length) return;
    if (key === 'Enter' || key === ' ') { event.preventDefault(); return; }
    const move = key === 'ArrowDown' || key === 'ArrowRight' ? 1 : key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : key === 'PageDown' ? config.visible : key === 'PageUp' ? -config.visible : 0;
    let next: number | undefined;
    if (key === 'Home') next = choices[0];
    else if (key === 'End') next = choices.at(-1);
    else if (move && config.loop) next = choices[mod(at + move, choices.length)];
    else if (move) {
      next = choices[clamp(at + move, 0, choices.length - 1)];
      if (next === current) { event.preventDefault(); nudge(Math.sign(move)); return; }
    } else if (key.length === 1 && !keyboard.ctrlKey && !keyboard.metaKey && !keyboard.altKey) {
      prefix += key.toLocaleLowerCase();
      clearTimeout(typing);
      typing = setTimeout(() => { prefix = ''; }, 600);
      next = choices.find((index) => items[index].label.toLocaleLowerCase().startsWith(prefix));
    }
    if (next === undefined) return;
    event.preventDefault();
    clearTimeout(settling);
    aim = null;
    select(next, true);
  });
  const form = root.closest('form');
  if (form) scope.on(form, 'reset', (event) => queueMicrotask(() => {
    if (scope.disposed || event.defaultPrevented) return;
    const index = find(initial);
    select(index >= 0 ? index : enabled()[0] ?? -1, true, false);
  }));
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(() => layout())).observe(viewport);
  scope.add(() => {
    clearTimeout(settling);
    clearTimeout(typing);
    interrupt();
    intro?.kill();
    kick?.kill();
    gsap.killTweensOf(heat);
    gsap.killTweensOf(nodes.map((node) => node.firstElementChild));
    gsap.killTweensOf(layers.filter(Boolean));
    gsap.killTweensOf(mark);
    if (slot) gsap.killTweensOf(slot);
    frame?.remove();
    for (const image of pool.values()) image.remove();
  });

  present();
  build();
  input.defaultValue = initial;
  layout();

  if (entrances() && items.length) {
    // The ring turns into place as it comes into focus; the value is already final.
    const to = state.offset;
    state.offset = to - 1.25;
    state.reveal = 0;
    passed = Math.round(state.offset);
    paint();
    glide = gsap.to(state, { offset: to, duration: 1, ease: EASE.sheet, onUpdate: paint, onComplete: () => { glide = null; } });
    intro = gsap.to(state, { reveal: 1, duration: 0.7, ease: 'power2.out', onUpdate: paint });
    blurIn(slot ?? frame, { from: 'soft', duration: 0.6 });
  }

  return {
    setValue(value, notify = false) {
      const next = find(value);
      // A hand on the ring wins; the parent hears the result when it lets go.
      if (next < 0 || next === current || drag || aim !== null) return;
      select(next, notify);
    },
    setOptions(next, notify = false) {
      if (scope.disposed) return;
      clearTimeout(settling);
      aim = null;
      interrupt();
      const before = valueOf();
      items = normalize(Array.isArray(next) ? next : []);
      current = find(before);
      if (current < 0) current = enabled()[0] ?? -1;
      state.offset = Math.max(0, current);
      passed = Math.round(state.offset);
      build();
      layout();
      if (notify && valueOf() !== before) { announce('input'); announce('change'); }
      else committed = valueOf();
    },
    update(next) {
      if (scope.disposed) return;
      const looped = config.loop;
      raw = { ...raw, ...next };
      config = resolve(raw);
      if (config.loop !== looped) { interrupt(); state.offset = Math.max(0, current); passed = Math.round(state.offset); }
      present();
      layout();
    },
    get value() { return valueOf(); },
    get index() { return current; },
    destroy: () => scope.dispose(),
  };
}
