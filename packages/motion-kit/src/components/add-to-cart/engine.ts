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
 */

export interface AddToCartOptions {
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
  readonly count: number;
}

const BOX = 56;
const FLIGHT = 0.62;

/** An element from an option, a selector, or a default lookup. */
const resolve = (option: HTMLElement | string | undefined, fallback: () => HTMLElement | null) =>
  option instanceof HTMLElement ? option : typeof option === 'string' ? document.querySelector<HTMLElement>(option) : fallback();

export function createAddToCart(root: HTMLElement | null, options: AddToCartOptions = {}): AddToCartInstance {
  const button = root ? (root.matches('button') ? root : root.querySelector<HTMLElement>('button')) : null;
  if (!root || !button) return inert({ add() {}, setCount() {}, count: 0 });
  registerMotion();
  const scope = createScope();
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

  const add = () => {
    if (scope.disposed) return;
    count += quantity;
    options.onAdd?.(count);
    root.dispatchEvent(new CustomEvent('mk:add', { bubbles: true, detail: { count } }));
    if (reduced()) return land(false);
    keep(press(button));
    const picture = image();
    const from = (picture ?? button).getBoundingClientRect();
    const cart = target();
    const to = cart?.getBoundingClientRect() ?? null;
    const { box, thumb, front, tape, left, right } = makeBox(picture);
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
      timeline.to(box, { x: dx, duration: FLIGHT, ease: EASE.signature }, start);
      timeline.to(box, { y: lift, duration: FLIGHT * 0.42, ease: 'power2.out' }, start);
      timeline.to(box, { y: dy, duration: FLIGHT * 0.58, ease: 'power2.in' }, start + FLIGHT * 0.42);
      timeline.fromTo(box, { rotation: 0 }, { rotation: 10, scale: 0.55, duration: FLIGHT, ease: 'power1.inOut' }, start);
      // 3 · Into the cart.
      timeline.to(box, { scale: 0.15, opacity: 0, duration: 0.14, ease: 'power2.in' }, start + FLIGHT - 0.04);
    } else timeline.to(box, { y: -24, opacity: 0, scale: 0.8, filter: 'blur(6px)', duration: 0.3, ease: 'power2.in' }, start);
    keep(timeline);
  };

  scope.on(button, 'click', add);

  return {
    add,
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
