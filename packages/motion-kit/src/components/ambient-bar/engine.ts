import { gsap, EASE, registerMotion } from '../../core/gsap';
import { entrances, reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { blurIn, press, rollDigits } from '../../motion/micro';

/*
 * AmbientBar: a floating bottom tab bar that picks up the light of what is
 * behind it. Three layers, none of which needs the content's cooperation:
 * - body: backdrop blur and a tint, so the content shows through softly;
 * - rim: a thin masked ring with its own backdrop-filter (strong blur,
 *   saturate, brightness). It shows what is really behind the bar, so it works
 *   over any content, needs no sampling and follows every scrolled pixel;
 * - source (optional): an img, video or canvas drawn into a tiny canvas (four
 *   columns) drives --mk-ambient-1..4 for a stronger glow that also spills
 *   outside the bar. Images sample when they load, video and canvas at a low
 *   rate (default 4 Hz) only while the bar is on screen. A tainted canvas
 *   (CORS) falls back silently to the first two layers. Colours crossfade in
 *   CSS through registered properties.
 * Nothing here may become a backdrop root: the root and its ancestors take no
 * filter, opacity or mask, so hideOnScroll and the entrance only move a custom
 * property read by `translate` (and never tween GSAP x/y on the root).
 *
 * Selection: a pill glides on EASE.swatch, its leading edge a little ahead, so
 * it stretches on the way; a new choice retargets from wherever it is. Drag
 * across the tabs moves the pill at once and selects on release, as a click on
 * that tab (a link navigates). The tab presses on pointerdown (Melonmind's
 * buttonClickAnimation) and the icon pops into its filled state. Badges roll
 * with rollDigits. Links (aria-current) or tabs (aria-selected), one tab stop,
 * arrows, Home and End. Reduced motion: every move is instant, every function
 * stays, and sampling drops to 1 Hz at most.
 */

export type AmbientBarBadge = number | string | boolean | null;
export type AmbientBarSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | string | null;
export type AmbientBarScroller = HTMLElement | Window | string | null;

export interface AmbientBarItem {
  /** Identifies the tab (default: data-value, then its label). */
  value?: string;
  label: string;
  /** A Material Symbols name, or inline SVG (trusted markup, it starts with `<`). */
  icon?: string;
  /** A link in 'nav' mode. */
  href?: string;
  /** A figure, or `true` for a dot. 0, false, null and '' show nothing. */
  badge?: AmbientBarBadge;
  /** Image URL shown instead of the icon (a profile tab). */
  avatar?: string;
  disabled?: boolean;
}

export interface AmbientBarOptions {
  /** Builds the tabs when the root has none (otherwise its links and buttons are the tabs). */
  items?: AmbientBarItem[];
  /** Chosen tab. */
  value?: string;
  /** Chosen tab at start when `value` is not given (default: the one marked current, else the first). */
  defaultValue?: string;
  /** Called when the user picks another tab. */
  onChange?: (value: string, item: AmbientBarItem) => void;
  /** Image, video or canvas (or a selector) to light the bar from. */
  source?: AmbientBarSource;
  /** Samples per second of a video or canvas source (default 4; 0 = only on load, seek and `sample()`). */
  sampleRate?: number;
  /** Strength of the rim and the glow (default 1; 0 turns the reflection off). */
  intensity?: number;
  /** Rim thickness in px (default 1.5). */
  rim?: number;
  /** Blur of the body in px (default 20). */
  blur?: number;
  /** 'absolute' (default, inside the nearest positioned ancestor), 'fixed' (to the viewport) or 'static' (in the flow). */
  position?: 'fixed' | 'absolute' | 'static';
  /** Slide away when scrolling down, come back when scrolling up (default false). */
  hideOnScroll?: boolean;
  /** What scrolls: an element, a selector or the window (default). An ancestor of the real scroller works too. */
  scroller?: AmbientBarScroller;
  /** 'nav' (default): links with aria-current. 'tabs': role tablist, aria-selected, selection follows the arrows. */
  mode?: 'nav' | 'tabs';
  /** Accessible name (default 'Principal' for nav, 'Secciones' for tabs). */
  label?: string;
  /** Rise and blur in on creation (default true). */
  entrance?: boolean;
  /** Tint of the body (default --mk-surface-3 at 80 %). */
  barColor?: string;
  /** Selection pill (default --mk-text at 9 %). */
  pillColor?: string;
  /** Text and icons (default --mk-muted). */
  textColor?: string;
  /** Text and icon of the chosen tab (default --mk-text). */
  activeTextColor?: string;
  /** Badge (default --mk-accent). */
  badgeColor?: string;
  /** Figure of the badge (default --mk-on-accent). */
  badgeTextColor?: string;
}

export interface AmbientBarInstance extends Instance {
  /** Choose a tab (animated); `notify` calls onChange and fires mk:change. */
  select(value: string, notify?: boolean): void;
  /** Change a tab's badge; the figure rolls. */
  setBadge(value: string, badge: AmbientBarBadge): void;
  /** Light the bar from another source, or from none. */
  setSource(source: AmbientBarSource): void;
  /** Watch another scroller for hideOnScroll. */
  setScroller(scroller: AmbientBarScroller): void;
  /** Read the source now (after drawing on a canvas with sampleRate 0). */
  sample(): void;
  /** Measure the tabs again. */
  refresh(): void;
  readonly value: string;
  readonly index: number;
  readonly items: HTMLElement[];
}

export interface AmbientBarChangeDetail {
  value: string;
  index: number;
  item: AmbientBarItem;
  element: HTMLElement;
  /** The click or key that chose it, if any: preventDefault() keeps a link from navigating. */
  originalEvent?: Event;
}

type Edge = 'l' | 'r';
interface Box {
  l: number;
  r: number;
}
interface Gesture {
  id: number;
  startX: number;
  startY: number;
  x: number;
  dragging: boolean;
  /** Root's left edge in the viewport. */
  origin: number;
  half: number;
  /** From the pointer to the pill's centre. */
  offset: number;
  chase: gsap.core.Tween | null;
}

const ITEM = 'a[href], button, [data-mk-ambient-item]';
const ICON = '[data-mk-ambient-icon], [data-mk-ambient-avatar], .mk-icon, svg, img';
const LAYERS = ['halo', 'rim', 'body', 'glow', 'pill'] as const;
const AMBIENT = ['--mk-ambient-1', '--mk-ambient-2', '--mk-ambient-3', '--mk-ambient-4'];
const VARS = {
  barColor: '--mk-ambient-bar-tint',
  pillColor: '--mk-ambient-bar-pill',
  textColor: '--mk-ambient-bar-text',
  activeTextColor: '--mk-ambient-bar-active-text',
  badgeColor: '--mk-ambient-bar-badge',
  badgeTextColor: '--mk-ambient-bar-badge-text',
} as const;

/** Sampling: four columns of two pixels each, three rows. */
const COLUMNS = 4;
const SPAN = 2;
const ROWS = 3;
/** Drag: px before the pointer takes the pill; scrolled px before the bar reacts. */
const DRAG_FROM = 6;
const SCROLL_FROM = 12;

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Average colours are dull: push them away from their grey, so the glow reads as light. */
const vivid = (r: number, g: number, b: number) => {
  const grey = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Steps of 4 keep a noisy video from rewriting the colours every sample.
  const push = (channel: number) => Math.round(Math.max(0, Math.min(255, grey + (channel - grey) * 1.4)) / 4) * 4;
  return `rgb(${Math.min(255, push(r))} ${Math.min(255, push(g))} ${Math.min(255, push(b))})`;
};

/** The colour of each column, or null for a frame with nothing on it. */
export function readColumns(data: Uint8ClampedArray | number[], columns = COLUMNS, span = SPAN, rows = ROWS) {
  const width = columns * span;
  const colors: string[] = [];
  let blank = true;
  for (let column = 0; column < columns; column++) {
    let r = 0;
    let g = 0;
    let b = 0;
    let weight = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < span; x++) {
        const at = (y * width + column * span + x) * 4;
        const alpha = data[at + 3] ?? 0;
        r += (data[at] ?? 0) * alpha;
        g += (data[at + 1] ?? 0) * alpha;
        b += (data[at + 2] ?? 0) * alpha;
        weight += alpha;
      }
    }
    if (weight) blank = false;
    colors.push(weight ? vivid(r / weight, g / weight, b / weight) : 'transparent');
  }
  return blank ? null : colors;
}

const glyph = (icon: string) => {
  const element = document.createElement('span');
  element.setAttribute('aria-hidden', 'true');
  if (icon.trim().startsWith('<')) {
    element.dataset.mkAmbientIcon = '';
    element.innerHTML = icon;
  } else {
    element.className = 'mk-icon';
    element.textContent = icon;
  }
  return element;
};

const build = (entry: AmbientBarItem, tabs: boolean) => {
  const link = Boolean(entry.href) && !tabs;
  const element = document.createElement(link ? 'a' : 'button');
  if (link) element.setAttribute('href', entry.href!);
  else element.setAttribute('type', 'button');
  if (entry.disabled) element.setAttribute(link ? 'aria-disabled' : 'disabled', link ? 'true' : '');
  if (entry.avatar) {
    const avatar = document.createElement('img');
    avatar.src = entry.avatar;
    avatar.alt = '';
    avatar.dataset.mkAmbientAvatar = '';
    element.append(avatar);
  } else if (entry.icon) element.append(glyph(entry.icon));
  const label = document.createElement('span');
  label.dataset.mkAmbientLabel = '';
  label.textContent = entry.label;
  element.append(label);
  return element;
};

const labelOf = (element: HTMLElement) => {
  const marked = element.querySelector('[data-mk-ambient-label]')?.textContent?.trim();
  if (marked) return marked;
  const text = [...element.childNodes]
    .filter((node) => node.nodeType === 3 || (node.nodeType === 1 && !(node as Element).matches(`${ICON}, [aria-hidden='true']`)))
    .map((node) => node.textContent)
    .join(' ')
    .trim();
  return text || element.getAttribute('aria-label') || '';
};

const badgeText = (badge: AmbientBarBadge | undefined) => {
  if (badge === true) return '';
  if (badge === false || badge === null || badge === undefined || badge === 0 || badge === '' || badge === '0') return null;
  return String(badge);
};

const find = <T extends Element>(selector: string): T | null => {
  try {
    return document.querySelector<T>(selector);
  } catch {
    warnOnce(`ambient-bar: invalid selector "${selector}"`);
    return null;
  }
};

const drawable = (source: unknown): source is HTMLImageElement | HTMLVideoElement | HTMLCanvasElement =>
  source instanceof HTMLImageElement || source instanceof HTMLVideoElement || source instanceof HTMLCanvasElement;

export function createAmbientBar(root: HTMLElement | null, options: AmbientBarOptions = {}): AmbientBarInstance {
  const idle = () =>
    inert<AmbientBarInstance>({ select() {}, setBadge() {}, setSource() {}, setScroller() {}, sample() {}, refresh() {}, value: '', index: -1, items: [] });
  if (!root) {
    warnOnce('ambient-bar: missing root');
    return idle();
  }
  registerMotion();
  const scope = createScope();
  const mode = options.mode === 'tabs' ? 'tabs' : 'nav';
  const tabs = mode === 'tabs';

  // ── Tabs: the markup's links and buttons, or built from options.items ───────
  let items = [...root.querySelectorAll<HTMLElement>(ITEM)];
  if (!items.length && options.items?.length) {
    items = options.items.map((entry) => build(entry, tabs));
    root.append(...items);
    scope.add(() => items.forEach((element) => element.remove()));
  }
  if (!items.length) {
    warnOnce('ambient-bar: needs links, buttons or options.items');
    scope.dispose();
    return idle();
  }
  const entries: AmbientBarItem[] = items.map((element, at) => {
    const given = options.items?.[at];
    const label = given?.label ?? labelOf(element);
    const href = element.getAttribute('href') ?? given?.href;
    const marked = element.dataset.badge;
    const badge = given?.badge ?? (marked === undefined ? undefined : marked === '' ? true : marked);
    return {
      ...given,
      value: given?.value ?? element.dataset.value ?? (label || String(at)),
      label,
      ...(href ? { href } : {}),
      ...(badge !== undefined ? { badge } : {}),
    };
  });
  const enabled = (element: HTMLElement) => !(element as HTMLButtonElement).disabled && element.getAttribute('aria-disabled') !== 'true';
  const indexOf = (value: string) => entries.findIndex((entry) => entry.value === value);
  const iconOf = (element: HTMLElement) => element.querySelector<HTMLElement>(ICON);

  // Numbers and colours become custom properties (only those given; each restored on destroy).
  const setVar = (name: string, value: string) => {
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
    if (typeof value === 'string' && value.trim()) setVar(name, value.trim());
  }
  if (finite(options.intensity)) setVar('--mk-ambient-bar-intensity', String(Math.max(0, options.intensity)));
  if (finite(options.rim)) setVar('--mk-ambient-bar-rim', `${Math.max(0, options.rim)}px`);
  if (finite(options.blur)) setVar('--mk-ambient-bar-blur', `${Math.max(0, options.blur)}px`);

  // ── Semantics ──────────────────────────────────────────────────────────────
  if (tabs) scope.attr(root, 'role', 'tablist');
  else if (root.localName !== 'nav') scope.attr(root, 'role', 'navigation');
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) scope.attr(root, 'aria-label', options.label ?? (tabs ? 'Secciones' : 'Principal'));
  scope.attr(root, 'data-mk-position', options.position === 'fixed' || options.position === 'static' ? options.position : 'absolute');
  items.forEach((element) => {
    scope.attr(element, 'data-mk-ambient-item', '');
    if (element.localName === 'button' && !element.hasAttribute('type')) scope.attr(element, 'type', 'button');
    if (tabs) scope.attr(element, 'role', 'tab');
  });

  // ── Layers (under the tabs, in paint order: each one sees the ones before) ──
  const parts = Object.fromEntries(
    LAYERS.map((name) => {
      const element = document.createElement('span');
      element.setAttribute(`data-mk-ambient-${name}`, '');
      element.setAttribute('aria-hidden', 'true');
      return [name, element];
    }),
  ) as Record<(typeof LAYERS)[number], HTMLElement>;
  root.prepend(...LAYERS.map((name) => parts[name]));
  scope.add(() => LAYERS.forEach((name) => parts[name].remove()));
  const pill = parts.pill;

  /** False inside a closed panel (visibility: hidden keeps the box, so the observers do not tell). */
  const shown = () =>
    typeof root.checkVisibility === 'function' ? root.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true } as CheckVisibilityOptions) : true;

  // ── The pill ───────────────────────────────────────────────────────────────
  let boxes: Box[] = [];
  let lowest = 0;
  let highest = 0;
  const shape: Box = { l: 0, r: 0 };
  let flight: gsap.core.Timeline | null = null;

  const measure = () => {
    // offsetLeft: transforms such as the press do not count.
    boxes = items.map((element) => ({ l: element.offsetLeft, r: element.offsetLeft + element.offsetWidth }));
    lowest = Math.min(...boxes.map((box) => box.l));
    highest = Math.max(...boxes.map((box) => box.r));
  };
  const draw = () => {
    // The swatch curve overshoots: at the bar's ends the pill squashes instead of leaving it.
    const l = Math.max(lowest, shape.l);
    const r = Math.min(highest, shape.r);
    pill.style.transform = `translate3d(${l}px, 0, 0)`;
    pill.style.width = `${Math.max(0, r - l)}px`;
  };

  const start = options.value ?? options.defaultValue;
  const marked = items.findIndex((element) => ['page', 'true'].includes(element.getAttribute('aria-current') ?? '') || element.getAttribute('aria-selected') === 'true');
  let index = start === undefined || indexOf(start) < 0 ? Math.max(0, marked) : indexOf(start);
  if (!enabled(items[index]!)) index = Math.max(0, items.findIndex(enabled));

  /** Exactly on the chosen tab, with nothing moving. */
  const settle = () => {
    if (scope.disposed) return;
    flight?.kill();
    flight = null;
    measure();
    Object.assign(shape, boxes[index]);
    draw();
  };
  const glide = () => {
    measure();
    const box = boxes[index]!;
    if (reduced()) return settle();
    flight?.kill();
    const [lead, trail]: Edge[] = box.l >= shape.l ? ['r', 'l'] : ['l', 'r'];
    flight = gsap
      .timeline({ onUpdate: draw, onComplete: settle })
      .to(shape, { [lead]: box[lead], duration: 0.42, ease: EASE.swatch }, 0)
      .to(shape, { [trail]: box[trail], duration: 0.5, ease: EASE.swatch }, 0.05);
  };

  /** One tab stop: the chosen tab, or the one the arrows moved to. */
  const rove = (at: number) => {
    items.forEach((element, i) => scope.attr(element, 'tabindex', i === at && enabled(element) ? '0' : '-1'));
  };
  const paint = () => {
    items.forEach((element, i) => {
      const on = i === index;
      if (tabs) scope.attr(element, 'aria-selected', String(on));
      else scope.attr(element, 'aria-current', on ? (element.localName === 'a' ? 'page' : 'true') : null);
      scope.attr(element, 'data-mk-active', on ? '' : null);
    });
    rove(index);
  };

  /** The new tab's icon pops into place while CSS swaps it to its filled state. */
  const swap = (element: HTMLElement) => {
    const icon = iconOf(element);
    if (!icon || reduced()) return;
    gsap.fromTo(icon, { scale: 0.72, y: 3 }, { scale: 1, y: 0, duration: 0.5, ease: EASE.click, overwrite: 'auto', clearProps: 'transform,translate,rotate,scale' });
  };

  const choose = (next: number, notify: boolean, event?: Event) => {
    if (scope.disposed) return;
    const element = items[next];
    if (!element || !enabled(element)) return;
    if (next === index) {
      // The same tab: only a pill left elsewhere (a cancelled drag) has anything to do.
      if (flight || shape.l !== boxes[index]?.l || shape.r !== boxes[index]?.r) glide();
      return;
    }
    index = next;
    paint();
    swap(element);
    glide();
    if (!notify) return;
    const item = entries[next]!;
    options.onChange?.(item.value!, item);
    const detail: AmbientBarChangeDetail = { value: item.value!, index: next, item, element, ...(event ? { originalEvent: event } : {}) };
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail }));
  };

  // ── Badges ─────────────────────────────────────────────────────────────────
  const badges = new Map<HTMLElement, HTMLElement>();
  const leaving = new Set<HTMLElement>();
  const writeBadge = (element: HTMLElement, badge: AmbientBarBadge | undefined, animate: boolean) => {
    const text = badgeText(badge);
    const current = badges.get(element);
    if (text === null) {
      if (!current) return;
      badges.delete(element);
      if (reduced()) return current.remove();
      leaving.add(current);
      gsap.to(current, {
        scale: 0,
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
        onComplete: () => {
          leaving.delete(current);
          current.remove();
        },
      });
      return;
    }
    if (!current) {
      const created = document.createElement('span');
      created.setAttribute('data-mk-ambient-badge', '');
      created.toggleAttribute('data-mk-dot', text === '');
      created.textContent = text;
      element.append(created);
      badges.set(element, created);
      if (animate && !reduced()) gsap.fromTo(created, { scale: 0 }, { scale: 1, duration: 0.3, ease: EASE.pop, clearProps: 'transform,translate,rotate,scale' });
      return;
    }
    current.toggleAttribute('data-mk-dot', text === '');
    rollDigits(current, text, Number(text) < Number(current.textContent) ? -1 : 1);
  };
  scope.add(() => {
    // rollDigits ends a running roll when it is called again.
    for (const badge of badges.values()) {
      rollDigits(badge, badge.textContent ?? '');
      gsap.killTweensOf(badge);
      badge.remove();
    }
    for (const badge of leaving) {
      gsap.killTweensOf(badge);
      badge.remove();
    }
  });
  items.forEach((element, at) => writeBadge(element, entries[at]!.badge, false));

  // ── Drag across the tabs ───────────────────────────────────────────────────
  let gesture: Gesture | null = null;
  let near = -1;
  /** The browser's own click after a drag, which must not choose anything. */
  let swallow = false;

  const mark = (next: number) => {
    if (next === near) return;
    if (near >= 0) items[near]?.removeAttribute('data-mk-near');
    near = next;
    if (near >= 0) items[near]?.setAttribute('data-mk-near', '');
  };
  const nearest = (centre: number) => {
    let best = index;
    let distance = Infinity;
    items.forEach((element, i) => {
      if (!enabled(element)) return;
      const gap = Math.abs((boxes[i]!.l + boxes[i]!.r) / 2 - centre);
      if (gap < distance) {
        distance = gap;
        best = i;
      }
    });
    return best;
  };
  const follow = () => {
    if (!gesture?.dragging) return;
    const { half } = gesture;
    const low = lowest + half;
    const high = highest - half;
    const wanted = gesture.x - gesture.origin + gesture.offset;
    // Past the ends it resists a little and squashes against the bar.
    const centre = wanted < low ? low - Math.min(6, (low - wanted) * 0.2) : wanted > high ? high + Math.min(6, (wanted - high) * 0.2) : wanted;
    shape.l = centre - half;
    shape.r = centre + half;
    draw();
    mark(nearest(centre));
  };
  const take = (current: Gesture) => {
    current.dragging = true;
    flight?.kill();
    flight = null;
    measure();
    try {
      root.setPointerCapture?.(current.id);
    } catch {
      // The pointer is already gone: its pointerup or cancel ends the drag.
    }
    root.setAttribute('data-mk-dragging', '');
    current.origin = root.getBoundingClientRect().left;
    current.half = (boxes[index]!.r - boxes[index]!.l) / 2;
    const x = current.x - current.origin;
    const onPill = x >= shape.l && x <= shape.r;
    current.offset = (shape.l + shape.r) / 2 - x;
    // A hand on the pill keeps its grip; one that started elsewhere brings the pill over.
    if (onPill) return;
    if (reduced()) current.offset = 0;
    else current.chase = gsap.to(current, { offset: 0, duration: 0.18, ease: 'power2.out', onUpdate: follow });
  };
  const onMove = (event: PointerEvent) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    gesture.x = event.clientX;
    if (!gesture.dragging) {
      const across = Math.abs(event.clientX - gesture.startX);
      if (across < DRAG_FROM || Math.abs(event.clientY - gesture.startY) > across) return;
      take(gesture);
    }
    follow();
  };
  const release = () => {
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onCancel);
    if (!gesture) return null;
    const ended = gesture;
    gesture = null;
    ended.chase?.kill();
    if (ended.dragging) {
      try {
        root.releasePointerCapture?.(ended.id);
      } catch {
        // Already released with the pointer.
      }
      root.removeAttribute('data-mk-dragging');
    }
    return ended;
  };
  const finish = (event: PointerEvent, commit: boolean) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const ended = release();
    if (!ended?.dragging) return;
    const next = commit && near >= 0 ? near : index;
    mark(-1);
    if (next === index) glide();
    // The same path as a tap: onChange, mk:change and, for a link, the navigation.
    else items[next]!.click();
    swallow = true;
    scope.timeout(() => {
      swallow = false;
    }, 350);
  };
  function onUp(event: PointerEvent) {
    finish(event, true);
  }
  function onCancel(event: PointerEvent) {
    finish(event, false);
  }
  scope.add(() => {
    release();
    mark(-1);
  });

  scope.on(root, 'pointerdown', (event) => {
    const pointer = event as PointerEvent;
    if (gesture || pointer.button !== 0) return;
    swallow = false;
    gesture = { id: pointer.pointerId, startX: pointer.clientX, startY: pointer.clientY, x: pointer.clientX, dragging: false, origin: 0, half: 0, offset: 0, chase: null };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onCancel);
    const element = (pointer.target as Element | null)?.closest<HTMLElement>('[data-mk-ambient-item]');
    if (element && enabled(element)) press(element);
  });
  // Links and images would start the browser's own drag.
  scope.on(root, 'dragstart', (event) => event.preventDefault());
  scope.on(
    root,
    'click',
    (event) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  scope.on(root, 'click', (event) => {
    const element = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-ambient-item]');
    const at = element ? items.indexOf(element) : -1;
    if (at < 0) return;
    if (!enabled(element!)) {
      event.preventDefault();
      return;
    }
    // A pointer pressed on pointerdown; this is the keyboard, or the end of a drag.
    if (!(event as MouseEvent).detail) press(element);
    choose(at, true, event);
  });

  // ── Keyboard ───────────────────────────────────────────────────────────────
  scope.on(root, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const focused = items.indexOf(document.activeElement as HTMLElement);
    if (focused < 0) return;
    const usable = items.filter(enabled);
    const at = usable.indexOf(items[focused]!);
    const forward = getComputedStyle(root).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    const next =
      key === forward ? usable[(at + 1) % usable.length]
      : key === backward ? usable[(at - 1 + usable.length) % usable.length]
      : key === 'Home' ? usable[0]
      : key === 'End' ? usable[usable.length - 1]
      : null;
    if (!next) {
      // Enter and Space on a tab that is not a button (links take Enter natively).
      const element = items[focused]!;
      if ((key === 'Enter' || key === ' ') && element.localName !== 'button' && (key === ' ' || element.localName !== 'a')) {
        event.preventDefault();
        element.click();
      }
      return;
    }
    event.preventDefault();
    next.focus();
    // Tabs follow focus; links only move it (Enter follows the link).
    if (tabs) {
      press(next);
      choose(items.indexOf(next), true, event);
    }
  });
  scope.on(root, 'focusin', (event) => {
    const at = items.indexOf(event.target as HTMLElement);
    if (at >= 0) rove(at);
  });
  scope.on(root, 'focusout', (event) => {
    if (!root.contains((event as FocusEvent).relatedTarget as Node | null)) rove(index);
  });

  // ── Sliding away (a custom property: GSAP must not touch the root's translate) ──
  const shift = { y: 0 };
  let slide: gsap.core.Tween | null = null;
  const writeShift = () => root.style.setProperty('--mk-ambient-bar-shift', `${shift.y}px`);
  const moveTo = (y: number, duration: number, ease: string) => {
    slide?.kill();
    slide = null;
    if (reduced()) {
      shift.y = y;
      return writeShift();
    }
    slide = gsap.to(shift, { y, duration, ease, onUpdate: writeShift });
  };
  scope.add(() => {
    slide?.kill();
    root.style.removeProperty('--mk-ambient-bar-shift');
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });

  let away = false;
  const setAway = (next: boolean) => {
    if (next === away) return;
    away = next;
    scope.attr(root, 'data-mk-hidden', next ? '' : null);
    if (next) moveTo(root.offsetHeight + (parseFloat(getComputedStyle(root).bottom) || 0) + 24, 0.4, EASE.sheet);
    else moveTo(0, 0.5, EASE.swatch);
  };

  let unbindScroller: (() => void) | null = null;
  const bindScroller = (scroller: AmbientBarScroller | undefined) => {
    unbindScroller?.();
    unbindScroller = null;
    setAway(false);
    if (!options.hideOnScroll) return;
    const target = typeof scroller === 'string' ? find<HTMLElement>(scroller) : (scroller ?? window);
    if (!target) return;
    let from: EventTarget | null = null;
    let last = 0;
    let travel = 0;
    const onScroll = (event: Event) => {
      if (!shown()) return;
      const element = event.target instanceof Element ? event.target : null;
      const y = element ? element.scrollTop : window.scrollY;
      // Another scroller inside the watched element: a new baseline, not a jump.
      if (event.target !== from) {
        from = event.target;
        last = y;
        return;
      }
      const delta = y - last;
      last = y;
      if (!delta) return;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (y <= 0 || travel < -SCROLL_FROM) setAway(false);
      else if (travel > SCROLL_FROM) {
        // The keyboard is in the bar: it stays where the focus ring can be seen.
        const focused = document.activeElement;
        if (!(focused && root.contains(focused) && focused.matches(':focus-visible'))) setAway(true);
      }
    };
    // Scroll does not bubble but it is captured, so an ancestor of the real scroller works; the window hears only itself.
    const listening = target === window ? { passive: true } : { passive: true, capture: true };
    target.addEventListener('scroll', onScroll, listening);
    unbindScroller = () => target.removeEventListener('scroll', onScroll, listening);
  };
  scope.add(() => unbindScroller?.());
  scope.on(root, 'focusin', () => setAway(false));

  // ── The source ─────────────────────────────────────────────────────────────
  let source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | null = null;
  let unbindSource: (() => void) | null = null;
  let tainted = false;
  let canvas: HTMLCanvasElement | null = null;
  let context: CanvasRenderingContext2D | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let inView = true;
  let watching: IntersectionObserver | null = null;
  const written: string[] = [];

  const stopTimer = () => {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
  };
  const unlight = () => {
    root.removeAttribute('data-mk-ambient-lit');
    for (const name of AMBIENT) root.style.removeProperty(name);
    written.length = 0;
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  };
  const ready = (from: NonNullable<typeof source>) => {
    if (from instanceof HTMLImageElement) return from.complete && from.naturalWidth > 0;
    if (from instanceof HTMLVideoElement) return from.readyState >= 2 && from.videoWidth > 0;
    return from.width > 0 && from.height > 0;
  };
  const sample = () => {
    if (!source || tainted || scope.disposed || !ready(source)) return;
    if (!context) {
      canvas = document.createElement('canvas');
      canvas.width = COLUMNS * SPAN;
      canvas.height = ROWS;
      context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.imageSmoothingQuality = 'high';
    }
    let colors: string[] | null;
    try {
      context.clearRect(0, 0, COLUMNS * SPAN, ROWS);
      context.drawImage(source, 0, 0, COLUMNS * SPAN, ROWS);
      colors = readColumns(context.getImageData(0, 0, COLUMNS * SPAN, ROWS).data);
    } catch (error) {
      // A cross-origin source: the rim and the body carry on without it, and without a warning.
      if ((error as DOMException).name === 'SecurityError') {
        tainted = true;
        stopTimer();
        unlight();
      }
      return;
    }
    if (!colors) return;
    colors.forEach((color, i) => {
      if (written[i] === color) return;
      written[i] = color;
      root.style.setProperty(AMBIENT[i]!, color);
    });
    root.setAttribute('data-mk-ambient-lit', '');
  };
  const rate = () => {
    const wanted = finite(options.sampleRate) ? Math.max(0, options.sampleRate) : 4;
    return reduced() ? Math.min(wanted, 1) : wanted;
  };
  const tick = () => {
    if (document.hidden || !shown()) return;
    if (source instanceof HTMLVideoElement && (source.paused || source.ended)) return;
    sample();
  };
  /** Runs only for a moving source, while the bar is on screen. */
  const schedule = () => {
    const moving = source instanceof HTMLVideoElement || source instanceof HTMLCanvasElement;
    const wanted = moving && !tainted && inView && rate() > 0;
    if (wanted && timer === null) timer = setInterval(tick, 1000 / rate());
    else if (!wanted) stopTimer();
  };
  const setSource = (next: AmbientBarSource | undefined) => {
    unbindSource?.();
    unbindSource = null;
    stopTimer();
    tainted = false;
    const element = typeof next === 'string' ? find(next) : next;
    if (next && !drawable(element)) warnOnce('ambient-bar: source must be an img, video or canvas');
    source = drawable(element) ? element : null;
    unlight();
    if (!source) return;
    if (!watching && typeof IntersectionObserver === 'function') {
      watching = scope.observe(
        new IntersectionObserver((seen) => {
          inView = seen[seen.length - 1]?.isIntersecting ?? inView;
          schedule();
        }),
      );
      watching.observe(root);
    }
    const events = source instanceof HTMLVideoElement ? ['loadeddata', 'seeked', 'play', 'pause'] : ['load'];
    const from = source;
    for (const name of events) from.addEventListener(name, sample);
    unbindSource = () => events.forEach((name) => from.removeEventListener(name, sample));
    sample();
    schedule();
  };
  scope.add(() => {
    unbindSource?.();
    stopTimer();
    unlight();
    canvas = null;
    context = null;
  });

  // ── Start ──────────────────────────────────────────────────────────────────
  paint();
  settle();
  scope.attr(root, 'data-mk-ready', '');
  if (typeof ResizeObserver === 'function') {
    scope.observe(
      new ResizeObserver(() => {
        if (!flight && !gesture?.dragging) settle();
      }),
    ).observe(root);
  }
  // Web fonts change the labels' widths.
  document.fonts?.ready.then(() => {
    if (!flight && !gesture?.dragging) settle();
  });
  if (options.entrance !== false && entrances()) {
    shift.y = 24;
    writeShift();
    moveTo(0, 0.5, EASE.pop);
    blurIn(items, { from: 'soft', stagger: 0.04, duration: 0.4 });
  }
  scope.add(() => {
    // By hand: GSAP reading an element in a display: none bar would move it in the DOM.
    for (const element of items.flatMap((item) => [item, iconOf(item)])) {
      if (!element) continue;
      gsap.killTweensOf(element);
      for (const name of ['transform', 'translate', 'rotate', 'scale', 'opacity', 'filter']) element.style.removeProperty(name);
      if (element.getAttribute('style') === '') element.removeAttribute('style');
    }
  });
  bindScroller(options.scroller);
  setSource(options.source ?? null);

  return {
    select(value, notify = false) {
      choose(indexOf(value), notify);
    },
    setBadge(value, badge) {
      const at = indexOf(value);
      if (at < 0 || scope.disposed) return;
      entries[at] = { ...entries[at]!, badge };
      writeBadge(items[at]!, badge, true);
    },
    setSource: (next) => {
      if (!scope.disposed) setSource(next);
    },
    setScroller: (next) => {
      if (!scope.disposed) bindScroller(next);
    },
    sample,
    refresh: settle,
    get value() {
      return entries[index]!.value!;
    },
    get index() {
      return index;
    },
    get items() {
      return [...items];
    },
    destroy: () => scope.dispose(),
  };
}
