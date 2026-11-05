import { gsap, EASE, ELASTIC, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press } from '../../motion/micro';
import { createGoo } from './goo';

/*
 * BlobNav: a pill bar whose chosen item sits in a bright blob that leaps to
 * the next one like a liquid. Its leading edge reaches the new item first
 * (swatch curve, .38,.49,0,1.5) while it thins and lifts out of the bar; the
 * trailing edge lets go 16 % later, leaving a droplet behind that pinches off
 * through a liquid neck; the blob lands with a squash and an elastic wobble,
 * and droplets burst around it and fall back in. A goo filter (the kit's
 * blur + alpha threshold, components/blob-nav/goo.ts) melts the shapes, only
 * on the blob layer: labels stay sharp and cross-fade to the inverse colour
 * when the blob arrives. Clicking again mid-flight retargets from where the
 * blob is. Links (aria-current) or tabs (role tab, aria-selected, roving
 * focus); arrows, Home and End. Reduced motion: the blob moves at once.
 */

export interface BlobNavItem {
  label: string;
  href?: string;
}

export interface BlobNavOptions {
  /** Builds the items when the root has none (otherwise its links/buttons are the items). */
  items?: BlobNavItem[];
  /** Index chosen at start (default: the item marked current/selected, else 0). */
  initialActive?: number;
  /** 'nav' (default): links with aria-current. 'tabs': role tablist, aria-selected, roving focus. */
  mode?: 'nav' | 'tabs';
  /** Accessible name (default 'Principal' for nav, 'Secciones' for tabs). */
  label?: string;
  /** Droplets around the blob when it lands (default 15; 0 = none). */
  particleCount?: number;
  /** [how far droplets burst out, how far from the centre they fall back] in px (default [90, 10]). */
  particleDistances?: [number, number] | number[];
  /** Swirl of the droplets on their way back, in degrees (default 100). */
  particleR?: number;
  /** Duration of the leap in ms (default 600). */
  animationTime?: number;
  /** Random extra time per droplet in ms (default 300). */
  timeVariance?: number;
  /** Droplet colours, used in turn (default: the blob's colour and a touch of accent). */
  colors?: string[];
  blobColor?: string;
  textColor?: string;
  activeTextColor?: string;
  barColor?: string;
  /** Item height in px (default 40). */
  height?: number;
  /** Blur of the goo in px (default 6; 0 = no goo). */
  gooStrength?: number;
  onChange?: (index: number, item: BlobNavItem) => void;
}

export interface BlobNavInstance extends Instance {
  /** Choose an item (animated); `notify` calls onChange and fires mk:change. */
  select(index: number, notify?: boolean): void;
  readonly index: number;
  readonly items: HTMLElement[];
}

export interface BlobNavChangeDetail {
  index: number;
  item: BlobNavItem;
  element: HTMLElement;
  /** The click or key that chose it, if any: preventDefault() keeps a link from navigating. */
  originalEvent?: Event;
}

const ITEM = 'a[href], button, [data-mk-blob-nav-item]';
const VARS = {
  blobColor: '--mk-blob-nav-blob',
  textColor: '--mk-blob-nav-text',
  activeTextColor: '--mk-blob-nav-active-text',
  barColor: '--mk-blob-nav-bar',
} as const;

const finite = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
const random = (min: number, max: number) => min + Math.random() * (max - min);

interface Box {
  l: number;
  r: number;
  cy: number;
  h: number;
}

export function createBlobNav(root: HTMLElement | null, options: BlobNavOptions = {}): BlobNavInstance {
  if (!root) {
    warnOnce('blob-nav: missing root');
    return inert({ select() {}, index: -1, items: [] });
  }
  registerMotion();
  const scope = createScope();
  const mode = options.mode === 'tabs' ? 'tabs' : 'nav';

  // ── Items: the markup's links/buttons, or built from options.items ─────────
  const own = (element: Element) => !element.closest('[data-mk-blob-nav-layer]');
  let items = [...root.querySelectorAll<HTMLElement>(ITEM)].filter(own);
  if (!items.length && options.items?.length) {
    items = options.items.map((entry) => {
      const element = document.createElement(entry.href ? 'a' : 'button');
      if (entry.href) element.setAttribute('href', entry.href);
      else element.setAttribute('type', 'button');
      element.textContent = entry.label;
      root.append(element);
      return element;
    });
    scope.add(() => items.forEach((element) => element.remove()));
  }
  if (!items.length) {
    warnOnce('blob-nav: needs links, buttons or options.items');
    scope.dispose();
    return inert({ select() {}, index: -1, items: [] });
  }
  const describe = (element: HTMLElement, at: number): BlobNavItem => {
    const given = options.items?.[at];
    const href = element.getAttribute('href') ?? undefined;
    return { label: given?.label ?? element.textContent?.trim() ?? '', ...(href ? { href } : given?.href ? { href: given.href } : {}) };
  };
  const enabled = (element: HTMLElement) => !(element as HTMLButtonElement).disabled && element.getAttribute('aria-disabled') !== 'true';

  // ── Settings ───────────────────────────────────────────────────────────────
  const time = Math.max(0.15, finite(options.animationTime, 600) / 1000);
  const variance = Math.max(0, finite(options.timeVariance, 300) / 1000);
  const count = Math.max(0, Math.min(40, Math.round(finite(options.particleCount, 15))));
  const distances = (options.particleDistances ?? []).map(Number);
  const reach = Math.max(0, finite(distances[0], 90));
  const settle = Math.max(0, finite(distances[1], 10));
  const swirl = finite(options.particleR, 100);
  const colors = options.colors?.length ? options.colors : ['var(--mk-blob-nav-particle)', 'var(--mk-blob-nav-blob)', 'var(--mk-blob-nav-particle-2)'];

  // Colour and size options become the component's custom properties (only those given; each restored on destroy).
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
  if (Number.isFinite(options.height)) setVar('--mk-blob-nav-height', `${options.height}px`);
  if (options.colors?.length) setVar('--mk-blob-nav-particle', options.colors[0]!);

  // ── Semantics ──────────────────────────────────────────────────────────────
  const isNav = root.localName === 'nav';
  if (mode === 'tabs') scope.attr(root, 'role', 'tablist');
  else if (!isNav) scope.attr(root, 'role', 'navigation');
  if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) scope.attr(root, 'aria-label', options.label ?? (mode === 'tabs' ? 'Secciones' : 'Principal'));
  scope.attr(root, 'data-mk-mode', mode);
  for (const element of items) {
    scope.attr(element, 'data-mk-blob-nav-item', '');
    if (element.localName === 'button' && !element.hasAttribute('type')) scope.attr(element, 'type', 'button');
    if (mode === 'tabs') scope.attr(element, 'role', 'tab');
  }

  // ── The blob layer (under the labels, the only part with the goo) ─────────
  const layer = document.createElement('span');
  layer.dataset.mkBlobNavLayer = '';
  layer.setAttribute('aria-hidden', 'true');
  const blob = document.createElement('span');
  blob.dataset.mkBlobNavBlob = '';
  layer.append(blob);
  root.prepend(layer);
  const goo = createGoo(root, layer, { strength: Math.max(0, finite(options.gooStrength, 6)), margin: Math.max(reach, 48) + 24 });
  const loose = new Set<gsap.core.Animation>();
  /** The droplets of the last splash, so a new leap can dissolve them. */
  const splashing = new Map<gsap.core.Timeline, HTMLElement>();
  let leap: gsap.core.Timeline | null = null;
  let cooling: gsap.core.Tween | null = null;
  let leaving: gsap.core.Tween | null = null;
  scope.add(() => {
    leap?.kill();
    cooling?.kill();
    leaving?.kill();
    for (const element of items) element.removeAttribute('data-mk-leaving');
    for (const animation of loose) animation.kill();
    loose.clear();
    gsap.killTweensOf(blob);
    goo.destroy();
    layer.remove();
  });

  // ── Geometry ───────────────────────────────────────────────────────────────
  /** An item's box inside the root (offsets: transforms such as the press do not count). */
  const boxOf = (element: HTMLElement): Box => {
    let x = 0;
    let y = 0;
    let node: HTMLElement | null = element;
    while (node && node !== root) {
      x += node.offsetLeft;
      y += node.offsetTop;
      const parent = node.offsetParent as HTMLElement | null;
      if (parent && parent !== root && !root.contains(parent)) {
        // The root is not the offset parent (it should be positioned): subtract its own offset.
        x -= root.offsetLeft;
        y -= root.offsetTop;
        break;
      }
      node = parent;
    }
    return { l: x, r: x + element.offsetWidth, cy: y + element.offsetHeight / 2, h: element.offsetHeight };
  };
  /** The blob's live shape; the leap tweens it and `draw` paints it. */
  const shape = { l: 0, r: 0, cy: 0, h: 0, lift: 0 };
  const draw = () => {
    gsap.set(blob, { x: shape.l, y: shape.cy - shape.h / 2 + shape.lift, width: Math.max(0, shape.r - shape.l), height: Math.max(0, shape.h) });
  };

  // ── State ──────────────────────────────────────────────────────────────────
  const marked = items.findIndex((element) => element.getAttribute('aria-current') === 'page' || element.getAttribute('aria-current') === 'true' || element.getAttribute('aria-selected') === 'true');
  const wanted = Number.isFinite(options.initialActive) ? Math.round(options.initialActive!) : marked >= 0 ? marked : 0;
  let index = Math.max(0, Math.min(items.length - 1, wanted));
  if (!enabled(items[index]!)) index = Math.max(0, items.findIndex(enabled));

  const paint = () => {
    items.forEach((element, i) => {
      const on = i === index;
      if (mode === 'tabs') {
        scope.attr(element, 'aria-selected', String(on));
        scope.attr(element, 'tabindex', on ? '0' : '-1');
      } else {
        scope.attr(element, 'aria-current', on ? (element.localName === 'a' ? 'page' : 'true') : null);
      }
      scope.attr(element, 'data-mk-active', on ? '' : null);
    });
  };

  const place = () => {
    if (scope.disposed) return;
    leap?.kill();
    leap = null;
    const box = boxOf(items[index]!);
    Object.assign(shape, box, { lift: 0 });
    gsap.set(blob, { scaleX: 1, scaleY: 1 });
    draw();
  };

  /** A droplet left where the blob was: it rounds up and pinches off. */
  const dropAt = (from: typeof shape, towards: number) => {
    const drop = document.createElement('span');
    drop.dataset.mkBlobNavDrop = '';
    layer.append(drop);
    const centre = (from.l + from.r) / 2;
    const size = Math.min(from.h, from.r - from.l);
    const state = { l: from.l, r: from.r, cy: from.cy + from.lift, h: from.h };
    const paintDrop = () => {
      gsap.set(drop, { x: state.l, y: state.cy - state.h / 2, width: Math.max(0, state.r - state.l), height: Math.max(0, state.h) });
    };
    paintDrop();
    const shift = towards * size * 0.18;
    const timeline = gsap.timeline({ onUpdate: paintDrop, onComplete: () => finish(), onInterrupt: () => finish() });
    const finish = () => {
      loose.delete(timeline);
      drop.remove();
    };
    timeline
      .to(state, { l: centre + shift - size * 0.36, r: centre + shift + size * 0.36, h: size * 0.72, duration: time * 0.34, ease: 'power2.in' }, 0)
      .to(state, { l: centre + shift, r: centre + shift, h: 0, duration: time * 0.3, ease: 'power2.in' }, time * 0.3);
    loose.add(timeline);
  };

  /** Droplets burst out of the landing blob's edge and fall back into it. */
  const splash = (target: Box, at: number) => {
    if (!count) return 0;
    const half = (target.r - target.l) / 2;
    const centreX = target.l + half;
    // Sideways they stay over the bar; up and down they stay close to it.
    const room = { left: target.l + 4, right: root.clientWidth - target.r + 4 };
    let longest = 0;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.dataset.mkBlobNavDrop = '';
      dot.style.background = colors[i % colors.length]!;
      layer.append(dot);
      const size = target.h * random(0.28, 0.46);
      const angle = (i / count) * Math.PI * 2 + random(-0.3, 0.3);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const out = reach * random(0.5, 1);
      const startX = centreX + cos * Math.max(0, half - size * 0.6);
      const startY = target.cy + sin * Math.max(0, target.h / 2 - size * 0.6);
      const peakX = centreX + cos * half + cos * Math.min(out * 0.6, cos >= 0 ? room.right : room.left);
      const peakY = target.cy + sin * Math.min(target.h / 2 + out * 0.26, target.h * 0.9);
      // On the way back each droplet swirls by up to particleR degrees and lands inside the blob.
      const back = angle + ((Math.random() < 0.5 ? -1 : 1) * swirl * random(0.5, 1) * Math.PI) / 180;
      const inner = Math.max(0, Math.min(settle, target.h / 2 - size / 2));
      const backX = centreX + Math.cos(back) * Math.min(half * 0.5 + inner, Math.max(0, half - size / 2));
      const backY = target.cy + Math.sin(back) * inner;
      const life = time * random(0.85, 1.05) + random(0, variance);
      longest = Math.max(longest, life);
      gsap.set(dot, { x: startX - size / 2, y: startY - size / 2, width: size, height: size, scale: 0 });
      const timeline = gsap.timeline({ delay: at + random(0, 0.06), onComplete: () => finish() });
      const finish = () => {
        loose.delete(timeline);
        splashing.delete(timeline);
        dot.remove();
      };
      splashing.set(timeline, dot);
      const outward = life * 0.36;
      timeline
        .set(dot, { scale: 0.5 }, 0)
        .to(dot, { x: peakX - size / 2, y: peakY - size / 2, scale: random(0.8, 1.1), duration: outward, ease: 'power3.out' }, 0)
        // x and y on different curves: the way back bends.
        .to(dot, { x: backX - size / 2, duration: life - outward, ease: 'power2.in' }, outward)
        .to(dot, { y: backY - size / 2, duration: life - outward, ease: 'sine.inOut' }, outward)
        .to(dot, { scale: 0.2, duration: life - outward, ease: 'power1.in' }, outward);
      loose.add(timeline);
    }
    return at + 0.06 + longest;
  };

  /** A new leap: droplets still waiting go, the flying ones shrink away where they are. */
  const dissolve = () => {
    for (const [timeline, dot] of [...splashing]) {
      const started = timeline.time() > 0;
      timeline.kill();
      splashing.delete(timeline);
      loose.delete(timeline);
      if (!started) {
        dot.remove();
        continue;
      }
      const fade = gsap.to(dot, { scale: 0, duration: 0.18, ease: 'power2.in', onComplete: () => {
        loose.delete(fade);
        dot.remove();
      } });
      loose.add(fade);
    }
  };

  /** The leap from wherever the blob is now to `element`. */
  const jump = (element: HTMLElement) => {
    const target = boxOf(element);
    if (reduced()) {
      for (const animation of loose) animation.kill();
      loose.clear();
      goo.off();
      return place();
    }
    leap?.kill();
    cooling?.kill();
    const from = { ...shape };
    const forward = (target.l + target.r) / 2 >= (from.l + from.r) / 2;
    const lead = forward ? 'r' : 'l';
    const trail = forward ? 'l' : 'r';
    const distance = Math.abs((target.l + target.r) / 2 - (from.l + from.r) / 2);
    const lift = -Math.min(target.h * 0.28, 4 + distance * 0.05);
    const T = time;
    // Overshoots in px (not a share of the distance): long leaps do not fly past the bar.
    const sign = forward ? 1 : -1;
    const reachOver = sign * Math.min(12, target.h * 0.3);
    const trailOver = sign * Math.min(10, (target.r - target.l) * 0.12);
    goo.warm(0.1);
    dissolve();
    dropAt(from, forward ? 1 : -1);
    root.style.setProperty('--mk-blob-nav-arrive', `${Math.round(T * 280)}ms`);
    leap = gsap.timeline({ onUpdate: draw });
    leap
      // The leading edge reaches out first and overshoots the new item a little…
      .to(shape, { [lead]: (forward ? target.r : target.l) + reachOver, duration: T * 0.34, ease: 'power3.out' }, 0)
      .to(shape, { [lead]: forward ? target.r : target.l, duration: T * 0.5, ease: EASE.swatch }, T * 0.34)
      // …the trailing edge lets go and catches up, so the blob stretches across, and wobbles in.
      .to(shape, { [trail]: (forward ? target.l : target.r) + trailOver, duration: T * 0.42, ease: 'power3.inOut' }, T * 0.16)
      .to(shape, { [trail]: forward ? target.l : target.r, duration: T * 0.7, ease: ELASTIC }, T * 0.58)
      // Thin while stretched, round again on landing.
      .to(shape, { h: target.h * 0.7, cy: target.cy, duration: T * 0.24, ease: 'power2.out' }, 0)
      .to(shape, { h: target.h, duration: T * 0.9, ease: ELASTIC }, T * 0.3)
      // A small leap out of the bar.
      .to(shape, { lift, duration: T * 0.22, ease: 'power2.out' }, 0)
      .to(shape, { lift: 0, duration: T * 0.42, ease: 'back.out(2.2)' }, T * 0.22)
      // Landing: squash, then wobble into a pill.
      .to(blob, { scaleX: 1.08, scaleY: 0.86, duration: T * 0.12, ease: 'power2.out' }, T * 0.44)
      .to(blob, { scaleX: 1, scaleY: 1, duration: T * 1.1, ease: 'elastic.out(1, 0.38)' }, T * 0.56);
    const splashEnd = splash(target, T * 0.4);
    const end = Math.max(T * 1.2, splashEnd);
    cooling = gsap.delayedCall(Math.max(0, end - 0.2), () => {
      goo.cool(0, 0.25);
    });
  };

  const choose = (next: number, notify: boolean, event?: Event) => {
    if (scope.disposed) return;
    const element = items[next];
    if (!element || !enabled(element)) return;
    if (next === index) {
      // The same item: a squeeze says "already here".
      if (!reduced() && !leap?.isActive()) gsap.fromTo(blob, { scaleX: 0.94, scaleY: 0.88 }, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
      return;
    }
    const left = items[index]!;
    index = next;
    paint();
    if (!reduced()) {
      // The old label keeps the inverse colour until the blob's trailing edge lets go of it.
      left.setAttribute('data-mk-leaving', '');
      leaving?.kill();
      leaving = gsap.delayedCall(time * 0.3, () => left.removeAttribute('data-mk-leaving'));
      for (const element of items) if (element !== left) element.removeAttribute('data-mk-leaving');
    }
    jump(element);
    if (!notify) return;
    const item = describe(element, next);
    options.onChange?.(next, item);
    const detail: BlobNavChangeDetail = { index: next, item, element, ...(event ? { originalEvent: event } : {}) };
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail }));
  };

  // ── Events ─────────────────────────────────────────────────────────────────
  scope.on(root, 'click', (event) => {
    const element = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-blob-nav-item]');
    const at = element ? items.indexOf(element) : -1;
    if (at < 0) return;
    if (!enabled(element!)) {
      event.preventDefault();
      return;
    }
    press(element);
    choose(at, true, event);
  });
  scope.on(root, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    const focused = items.indexOf(document.activeElement as HTMLElement);
    if (focused < 0) return;
    const usable = items.filter(enabled);
    const at = usable.indexOf(items[focused]!);
    const next =
      key === 'ArrowRight' || key === 'ArrowDown' ? usable[(at + 1) % usable.length]
      : key === 'ArrowLeft' || key === 'ArrowUp' ? usable[(at - 1 + usable.length) % usable.length]
      : key === 'Home' ? usable[0]
      : key === 'End' ? usable[usable.length - 1]
      : null;
    if (!next) {
      // Enter and Space on a tab that is not a button choose it (links and buttons do it natively).
      if ((key === 'Enter' || key === ' ') && items[focused]!.localName !== 'button' && items[focused]!.localName !== 'a') {
        event.preventDefault();
        press(items[focused]);
        choose(focused, true, event);
      }
      return;
    }
    event.preventDefault();
    next.focus();
    // Tabs follow focus; links only move focus (Enter follows the link).
    if (mode === 'tabs') choose(items.indexOf(next), true, event);
  });

  paint();
  place();
  if (typeof ResizeObserver === 'function') {
    let first = true;
    scope.observe(new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      if (!leap?.isActive()) place();
      else leap.eventCallback('onComplete', place);
    })).observe(root);
  }
  // Web fonts change the labels' widths.
  document.fonts?.ready.then(() => {
    if (!scope.disposed && !leap?.isActive()) place();
  });
  scope.attr(root, 'data-mk-ready', '');
  scope.add(() => {
    root.style.removeProperty('--mk-blob-nav-arrive');
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });

  return {
    select(next, notify = false) {
      choose(Math.round(next), notify);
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
