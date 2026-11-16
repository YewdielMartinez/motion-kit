import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press, ringPulse, rollDigits } from '../../motion/micro';

/*
 * Add to cart: the button packs the product and sends it to the cart. A copy of
 * the product's picture shrinks and drops into a little box whose flaps close
 * with a bounce and whose tape draws itself (.6 s); the box flies to the cart on
 * an arc (x on the signature curve, y up then down, a slight spin, shrinking,
 * .62 s), dives into it, and the cart bumps, pulses a ring and rolls its count.
 * Each click sends its own box; the cart shows the latest count when a box
 * lands. With reduced motion the count changes at once. The flight comes from
 * the mini POS's flyToCart; the packing is new.
 *
 * variant 'dot' is the simple one: each click gives birth to a circle at the
 * pointer (the button's centre for the keyboard) that flies the same arc to the
 * cart in about half a second, stretching along its path, shrinking, and diving
 * in. The ground (colour, size, durations) comes from --mk-cart-* variables,
 * read from the root when the click happens, because the flier lives on <body>.
 */

export type AddToCartVariant = 'box' | 'dot';
export type AddToCartDot = 'plain' | 'image';

export interface AddToCartOptions {
  /** 'box' (default) packs the product in a box; 'dot' sends a plain circle. */
  variant?: AddToCartVariant;
  /** variant 'dot': 'plain' (default) or 'image', the product's picture inside the circle. */
  dot?: AddToCartDot;
  /** Where the box goes: an element, a selector, or (default) the first visible [data-mk-cart-target]. */
  target?: HTMLElement | string;
  /** The picture packed: an element, a selector, or (default) the [data-mk-cart-image] of the [data-mk-cart-item] around the button. */
  image?: HTMLElement | string;
  /** Items each click adds (default 1). */
  quantity?: number;
  /** The cart's count to start from (default: the number in the target's [data-mk-cart-count], else 0). */
  count?: number;
  /** Announced after a box lands (default 'Añadido al carrito'). */
  label?: string;
  /** A click: the new count (right away). */
  onAdd?: (count: number) => void;
  /** A box landed in the cart. */
  onLand?: (count: number) => void;
}

export interface AddToCartInstance extends Instance {
  /** Send a box, as a click does. */
  add(): void;
  setCount(count: number): void;
  /** Change the variant in place; flights already in the air finish as they began. */
  setVariant(variant: AddToCartVariant): void;
  setDot(dot: AddToCartDot): void;
  readonly count: number;
  readonly variant: AddToCartVariant;
}

const BOX = 56;
const FLIGHT = 0.62;
const DOT_FLIGHT = 0.5;
/** Variables the flier needs: it lives on <body>, so they are copied from the root when it is born. */
const VARS = ['--mk-cart-box', '--mk-cart-box-shade', '--mk-cart-tape', '--mk-cart-box-duration', '--mk-cart-dot-size', '--mk-cart-dot-bg', '--mk-cart-dot-shadow', '--mk-cart-dot-duration'];

/** '.5s', '500ms' or '0.5' as seconds; anything else falls back. */
const toSeconds = (value: string, fallback: number) => {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number) || number <= 0) return fallback;
  return /ms\s*$/.test(value) ? number / 1000 : number;
};
const asVariant = (value: unknown): AddToCartVariant => (value === 'dot' ? 'dot' : 'box');
const asDot = (value: unknown): AddToCartDot => (value === 'image' ? 'image' : 'plain');

/** An element from an option, a selector, or a default lookup. */
const resolve = (option: HTMLElement | string | undefined, fallback: () => HTMLElement | null) =>
  option instanceof HTMLElement ? option : typeof option === 'string' ? document.querySelector<HTMLElement>(option) : fallback();

export function createAddToCart(root: HTMLElement | null, options: AddToCartOptions = {}): AddToCartInstance {
  const button = root ? (root.matches('button') ? root : root.querySelector<HTMLElement>('button')) : null;
  if (!root || !button) return inert({ add() {}, setCount() {}, setVariant() {}, setDot() {}, count: 0, variant: 'box' });
  registerMotion();
  const scope = createScope();
  let variant = asVariant(options.variant);
  let dotKind = asDot(options.dot);
  const quantity = Number.isFinite(options.quantity) && options.quantity! > 0 ? Math.round(options.quantity!) : 1;

  const target = () =>
    resolve(options.target, () => {
      const all = [...document.querySelectorAll<HTMLElement>('[data-mk-cart-target]')];
      return all.find((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.bottom > 0 && box.top < innerHeight;
      }) ?? all[0] ?? null;
    });
  const image = () => resolve(options.image, () => button.closest('[data-mk-cart-item]')?.querySelector<HTMLElement>('[data-mk-cart-image]') ?? null);
  const counter = () => target()?.querySelector<HTMLElement>('[data-mk-cart-count]') ?? null;
  const read = Number.parseInt(counter()?.textContent ?? '', 10);
  let count = Number.isFinite(options.count) ? Math.max(0, Math.round(options.count!)) : Number.isFinite(read) ? read : 0;

  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  root.append(status);
  scope.add(() => status.remove());
  scope.attr(root, 'data-mk-ready', '');

  const boxes = new Set<HTMLElement>();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    for (const box of boxes) box.remove();
    boxes.clear();
  });

  /** The cart takes the box: it bumps, pulses and rolls its count to the latest number. */
  const land = (animate: boolean) => {
    const cart = target();
    const number = counter();
    const text = String(count);
    if (number && number.textContent !== text) {
      if (animate) keep(rollDigits(number, text, 1, 0.35));
      else number.textContent = text;
    }
    if (cart && animate) {
      keep(gsap.fromTo(cart, { scale: 1 }, { scale: 1.1, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1, clearProps: 'transform' }));
      keep(ringPulse(cart));
    }
    status.textContent = `${options.label ?? 'Añadido al carrito'}: ${count}`;
    options.onLand?.(count);
    root.dispatchEvent(new CustomEvent('mk:land', { bubbles: true, detail: { count } }));
  };

  /** The box: the picture inside, a front, two flaps and a strip of tape. */
  const makeBox = (picture: HTMLElement | null) => {
    const box = document.createElement('div');
    box.dataset.mkCartBox = '';
    box.setAttribute('aria-hidden', 'true');
    let thumb: HTMLImageElement | null = null;
    const src = picture instanceof HTMLImageElement ? picture.currentSrc || picture.getAttribute('src') : null;
    if (src) {
      thumb = document.createElement('img');
      thumb.src = src;
      thumb.alt = '';
      thumb.dataset.mkCartThumb = '';
      box.append(thumb);
    }
    const front = document.createElement('span');
    front.dataset.mkCartFront = '';
    const tape = document.createElement('span');
    tape.dataset.mkCartTape = '';
    front.append(tape);
    const left = document.createElement('span');
    left.dataset.mkCartFlap = 'left';
    const right = document.createElement('span');
    right.dataset.mkCartFlap = 'right';
    box.append(front, left, right);
    return { box, thumb, front, tape, left, right };
  };

  /** A flier lives on <body>: it carries the --mk-cart-* values the root sees. */
  const inherit = (element: HTMLElement) => {
    const style = getComputedStyle(root);
    for (const name of VARS) {
      const value = style.getPropertyValue(name).trim();
      if (value) element.style.setProperty(name, value);
    }
    return style;
  };
  const seconds = (style: CSSStyleDeclaration, name: string, fallback: number) => toSeconds(style.getPropertyValue(name).trim(), fallback);

  /** The dot: one circle (the picture inside, if asked) born at the pointer, stretching along its arc to the cart. */
  const sendDot = (origin: { x: number; y: number } | null) => {
    const picture = dotKind === 'image' ? image() : null;
    const src = picture instanceof HTMLImageElement ? picture.currentSrc || picture.getAttribute('src') : null;
    const dot = document.createElement('div');
    dot.dataset.mkCartDot = '';
    dot.setAttribute('aria-hidden', 'true');
    if (src) {
      dot.dataset.image = '';
      const thumb = document.createElement('img');
      thumb.src = src;
      thumb.alt = '';
      dot.append(thumb);
    }
    const style = inherit(dot);
    document.body.append(dot);
    boxes.add(dot);
    const size = dot.offsetWidth || 28;
    const bounds = button.getBoundingClientRect();
    const at = origin ?? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    Object.assign(dot.style, { left: `${at.x - size / 2}px`, top: `${at.y - size / 2}px` });
    const duration = seconds(style, '--mk-cart-dot-duration', DOT_FLIGHT);

    // A ripple stays where the click happened: the dot leaves a ring behind.
    const ripple = document.createElement('div');
    ripple.dataset.mkCartRipple = '';
    ripple.setAttribute('aria-hidden', 'true');
    inherit(ripple);
    document.body.append(ripple);
    boxes.add(ripple);
    Object.assign(ripple.style, { left: `${at.x - size / 2}px`, top: `${at.y - size / 2}px`, width: `${size}px`, height: `${size}px` });
    keep(gsap.fromTo(ripple, { scale: 0.6, opacity: 0.5 }, { scale: 2.2, opacity: 0, duration: 0.42, ease: 'power2.out', onComplete: () => { ripple.remove(); boxes.delete(ripple); } }));

    const to = target()?.getBoundingClientRect() ?? null;
    // size = grow × shrink × dive, drawn each frame together with the stretch along the velocity.
    const state = { grow: 0.25, shrink: 1, dive: 1 };
    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;
    let angle = 0;
    let stretch = 1;
    const render = () => {
      const x = Number(gsap.getProperty(dot, 'x')) || 0;
      const y = Number(gsap.getProperty(dot, 'y')) || 0;
      const time = timeline.time();
      const dt = time - lastTime;
      if (dt > 0.0001) {
        const vx = (x - lastX) / dt;
        const vy = (y - lastY) / dt;
        const speed = Math.hypot(vx, vy);
        // Lean into the motion (an ellipse is symmetric: the angle lives in (-90, 90]).
        if (speed > 120) {
          let next = (Math.atan2(vy, vx) * 180) / Math.PI;
          if (next > 90) next -= 180;
          else if (next <= -90) next += 180;
          angle = next;
        }
        stretch = 1 + Math.min(0.55, speed / 2200);
        lastX = x;
        lastY = y;
        lastTime = time;
      }
      const scale = state.grow * state.shrink * state.dive;
      gsap.set(dot, { rotation: angle, scaleX: scale * stretch, scaleY: scale / Math.sqrt(stretch) });
    };
    const timeline = gsap.timeline({
      onUpdate: render,
      onComplete: () => {
        dot.remove();
        boxes.delete(dot);
        land(true);
      },
    });
    timeline.fromTo(state, { grow: 0.25 }, { grow: 1, duration: 0.16, ease: EASE.pop }, 0);
    if (to) {
      const dx = to.left + to.width / 2 - at.x;
      const dy = to.top + to.height / 2 - at.y;
      const lift = Math.min(dy, 0) - 64;
      timeline.to(dot, { x: dx, duration, ease: EASE.signature }, 0);
      timeline.to(dot, { y: lift, duration: duration * 0.42, ease: 'power2.out' }, 0);
      timeline.to(dot, { y: dy, duration: duration * 0.58, ease: 'power2.in' }, duration * 0.42);
      timeline.to(state, { shrink: 0.6, duration, ease: 'power1.inOut' }, 0);
      timeline.to(state, { dive: 0.2, duration: 0.12, ease: 'power2.in' }, duration - 0.04);
      timeline.to(dot, { opacity: 0, duration: 0.12, ease: 'power2.in' }, duration - 0.04);
    } else {
      timeline.to(dot, { y: -28, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.1);
      timeline.to(state, { dive: 0.4, duration: 0.3, ease: 'power2.in' }, 0.1);
    }
    render();
    keep(timeline);
  };

  const add = (origin: { x: number; y: number } | null = null) => {
    if (scope.disposed) return;
    count += quantity;
    options.onAdd?.(count);
    root.dispatchEvent(new CustomEvent('mk:add', { bubbles: true, detail: { count } }));
    if (reduced()) return land(false);
    keep(press(button));
    if (variant === 'dot') return sendDot(origin);
    const style = getComputedStyle(root);
    const flight = seconds(style, '--mk-cart-box-duration', FLIGHT);
    const picture = image();
    const from = (picture ?? button).getBoundingClientRect();
    const cart = target();
    const to = cart?.getBoundingClientRect() ?? null;
    const { box, thumb, front, tape, left, right } = makeBox(picture);
    inherit(box);
    const startX = from.left + from.width / 2 - BOX / 2;
    const startY = from.top + from.height / 2 - BOX / 2;
    Object.assign(box.style, { left: `${startX}px`, top: `${startY}px`, width: `${BOX}px`, height: `${BOX}px` });
    document.body.append(box);
    boxes.add(box);
    const gone = () => {
      box.remove();
      boxes.delete(box);
    };

    const timeline = gsap.timeline({
      onComplete: () => {
        gone();
        land(true);
      },
    });
    // 1 · Packing: the picture shrinks into the box, the box rises around it, the flaps close, the tape draws.
    if (thumb) {
      const scale = Math.max(from.width, from.height) / 40 || 1;
      timeline.fromTo(thumb, { scale, y: 0, opacity: 1 }, { scale: 1, y: -14, duration: 0.32, ease: EASE.signature }, 0);
      timeline.to(thumb, { y: 4, duration: 0.16, ease: 'power2.in' }, 0.3);
    }
    timeline.fromTo(front, { scaleY: 0 }, { scaleY: 1, duration: 0.26, ease: EASE.pop }, 0.08);
    timeline.fromTo([left, right], { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.12);
    timeline.fromTo(left, { rotation: -70 }, { rotation: 0, duration: 0.3, ease: EASE.click }, 0.38);
    timeline.fromTo(right, { rotation: 70 }, { rotation: 0, duration: 0.3, ease: EASE.click }, 0.43);
    timeline.fromTo(tape, { scaleY: 0 }, { scaleY: 1, duration: 0.16, ease: EASE.wipe }, 0.62);
    // 2 · The flight: an arc to the cart (x on the signature curve, y up then down), a slight spin, smaller.
    const start = 0.74;
    if (to) {
      const dx = to.left + to.width / 2 - (startX + BOX / 2);
      const dy = to.top + to.height / 2 - (startY + BOX / 2);
      const lift = Math.min(dy, 0) - 70;
      timeline.to(box, { x: dx, duration: flight, ease: EASE.signature }, start);
      timeline.to(box, { y: lift, duration: flight * 0.42, ease: 'power2.out' }, start);
      timeline.to(box, { y: dy, duration: flight * 0.58, ease: 'power2.in' }, start + flight * 0.42);
      timeline.fromTo(box, { rotation: 0 }, { rotation: 10, scale: 0.55, duration: flight, ease: 'power1.inOut' }, start);
      // 3 · Into the cart.
      timeline.to(box, { scale: 0.15, opacity: 0, duration: 0.14, ease: 'power2.in' }, start + flight - 0.04);
    } else timeline.to(box, { y: -24, opacity: 0, scale: 0.8, filter: 'blur(6px)', duration: 0.3, ease: 'power2.in' }, start);
    keep(timeline);
  };

  scope.on(button, 'click', (event) => {
    // A pointer click starts at the pointer; the keyboard's click (detail 0) starts at the button's centre.
    const pointer = event as MouseEvent;
    add(pointer.detail > 0 && (pointer.clientX || pointer.clientY) ? { x: pointer.clientX, y: pointer.clientY } : null);
  });

  return {
    add: () => add(),
    setVariant(next) {
      variant = asVariant(next);
    },
    setDot(next) {
      dotKind = asDot(next);
    },
    get variant() {
      return variant;
    },
    setCount(next) {
      if (!Number.isFinite(next)) return;
      count = Math.max(0, Math.round(next));
      const number = counter();
      if (number) number.textContent = String(count);
    },
    get count() {
      return count;
    },
    destroy: () => scope.dispose(),
  };
}
