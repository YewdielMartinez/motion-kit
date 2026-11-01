import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * Bidirectional slider: a value either side of an origin (−100…100 around 0 by
 * default), for volume, balance, exposure or a correction. The fill grows from
 * the origin towards the thumb in the "less" or "more" colour; crossing the
 * origin pops its notch; reaching an end bumps that end's icon. Dragging past
 * an end stretches the track like rubber (up to 4 %) and it springs back when
 * let go. The − and + buttons step it (held, they repeat), a double click
 * glides back to the origin, and a bubble shows the signed value while it is
 * held or focused. Keys, the buttons and setValue glide on the swatch curve
 * (.38,.49,0,1.5); dragging follows the pointer. Built on a native
 * <input type="range"> (keyboard, touch, forms and assistive tech).
 */

export interface BidirectionalSliderOptions {
  /** Default −100. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Where the fill starts (default 0, kept inside min…max). */
  origin?: number;
  step?: number;
  value?: number;
  disabled?: boolean;
  name?: string;
  /** Accessible name of the input. */
  label?: string;
  /** The end icons: − and + (default), the speaker, or none. */
  icons?: 'signs' | 'volume' | false;
  /** Text for the bubble and aria-valuetext (default: signed, "+24", "−12"). */
  formatValue?: (value: number) => string;
  onInput?: (value: number) => void;
  onChange?: (value: number) => void;
}

export interface BidirectionalSliderInstance extends Instance {
  setValue(value: number, notify?: boolean): void;
  /** Back to the origin. */
  reset(notify?: boolean): void;
  readonly value: number;
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const ICONS = {
  signs: ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>'],
  volume: [
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18 7a7 7 0 0 1 0 10"/></svg>',
  ],
} as const;

export function createBidirectionalSlider(root: HTMLElement | null, options: BidirectionalSliderOptions = {}): BidirectionalSliderInstance {
  if (!root) return inert({ setValue() {}, reset() {}, value: 0 });
  registerMotion();
  const scope = createScope();
  const min = finite(options.min) ? options.min : -100;
  const max = finite(options.max) && options.max > min ? options.max : Math.max(min + 1, 100);
  const origin = Math.min(max, Math.max(min, finite(options.origin) ? options.origin : 0));
  const step = finite(options.step) && options.step > 0 ? options.step : 1;
  const decimals = (String(step).split('.')[1] ?? '').length;
  const snap = (n: number) => Number(Math.min(max, Math.max(min, Math.round((n - min) / step) * step + min)).toFixed(decimals));
  const format =
    options.formatValue ??
    ((n: number) => {
      const delta = Number((n - origin).toFixed(decimals));
      const text = new Intl.NumberFormat(undefined, { maximumFractionDigits: decimals }).format(Math.abs(delta));
      return delta > 0 ? `+${text}` : delta < 0 ? `−${text}` : text;
    });

  const made = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element, data: string) => {
    const element = document.createElement(tag);
    element.setAttribute(`data-mk-bislider-${data}`, '');
    parent.append(element);
    scope.add(() => element.remove());
    return element;
  };
  const icons = options.icons === false ? null : ICONS[options.icons ?? 'signs'];
  const less = icons ? made('button', root, 'less') : null;
  const track = made('span', root, 'track');
  const more = icons ? made('button', root, 'more') : null;
  if (less && more && icons) {
    less.type = more.type = 'button';
    less.tabIndex = more.tabIndex = -1;
    less.innerHTML = icons[0];
    more.innerHTML = icons[1];
    less.setAttribute('aria-label', 'Menos');
    more.setAttribute('aria-label', 'Más');
    root.prepend(less);
  }
  // The fill and notch are clipped to the track's corners; the thumb and bubble are not.
  const clip = made('span', track, 'clip');
  clip.setAttribute('aria-hidden', 'true');
  const fill = made('span', clip, 'fill');
  const notch = made('span', clip, 'notch');
  const thumb = made('span', track, 'thumb');
  const bubble = made('span', track, 'bubble');
  for (const part of [fill, notch, thumb, bubble]) part.setAttribute('aria-hidden', 'true');

  let input = root.querySelector<HTMLInputElement>('input[type="range"]');
  if (input) {
    // An authored input goes into the track and back to its place (with its attributes) on destroy.
    const kept = input;
    const place = { parent: kept.parentNode, next: kept.nextSibling };
    const saved = ['min', 'max', 'step', 'value', 'data-mk-bislider-input'].map((name) => [name, kept.getAttribute(name)] as const);
    const value = kept.value;
    scope.add(() => {
      for (const [name, was] of saved) {
        if (was === null) kept.removeAttribute(name);
        else kept.setAttribute(name, was);
      }
      kept.value = value;
      place.parent?.insertBefore(kept, place.next);
    });
  } else {
    input = document.createElement('input');
    input.type = 'range';
    scope.add(() => input!.remove());
  }
  const range = input;
  track.append(range);
  range.dataset.mkBisliderInput = '';
  range.min = String(min);
  range.max = String(max);
  range.step = String(step);
  if (options.name) scope.attr(range, 'name', options.name);
  if (options.label && !range.getAttribute('aria-label')) scope.attr(range, 'aria-label', options.label);
  if (options.disabled) scope.attr(range, 'disabled', '');
  const start = snap(finite(options.value) ? options.value : range.getAttribute('value') !== null ? Number(range.getAttribute('value')) : origin);
  range.value = String(start);
  range.defaultValue = String(start);
  scope.attr(root, 'data-mk-ready', '');

  let value = start;
  let committed = start;
  /** What is drawn (trails the value while gliding). */
  const shown = { v: start };
  const pct = (n: number) => ((n - min) / (max - min)) * 100;
  notch.style.left = `${pct(origin)}%`;

  const paint = () => {
    const at = pct(shown.v);
    const from = pct(origin);
    fill.style.left = `${Math.min(at, from)}%`;
    fill.style.width = `${Math.abs(at - from)}%`;
    thumb.style.left = `${at}%`;
    bubble.style.left = `${at}%`;
    root.setAttribute('data-mk-side', shown.v > origin ? 'more' : shown.v < origin ? 'less' : 'origin');
  };
  scope.add(() => root.removeAttribute('data-mk-side'));
  const describe = () => {
    const text = format(value);
    bubble.textContent = text;
    range.setAttribute('aria-valuetext', text);
  };
  scope.add(() => range.removeAttribute('aria-valuetext'));

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    gsap.killTweensOf(shown);
    for (const effect of effects) effect.kill();
    effects.clear();
  });
  const bump = (element: Element | null, scale = 1.25) => {
    if (!element || reduced()) return;
    keep(gsap.fromTo(element, { scale }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' }));
  };

  let held = false;
  /** Set the value; `glide` tweens the drawing, else it follows at once. */
  const set = (next: number, glide: boolean, notify: 'input' | 'change' | false) => {
    const before = value;
    value = snap(next);
    range.value = String(value);
    describe();
    gsap.killTweensOf(shown);
    if (glide && !reduced()) keep(gsap.to(shown, { v: value, duration: 0.45, ease: EASE.swatch, onUpdate: paint }));
    else {
      shown.v = value;
      paint();
    }
    // Crossing the origin pops its notch; arriving at an end bumps that end's icon.
    if ((before - origin) * (value - origin) < 0 || (before !== origin && value === origin)) bump(notch, 1.8);
    if (value !== before && value === max) bump(more);
    if (value !== before && value === min) bump(less);
    if (notify && value !== before) {
      options.onInput?.(value);
      root.dispatchEvent(new CustomEvent('mk:input', { bubbles: true, detail: { value } }));
    }
    if (notify === 'change') commit();
  };
  const commit = () => {
    if (value === committed) return;
    committed = value;
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } }));
  };

  scope.on(range, 'input', () => {
    const next = Number(range.value);
    const before = value;
    set(next, !held, false);
    if (value !== before) {
      options.onInput?.(value);
      root.dispatchEvent(new CustomEvent('mk:input', { bubbles: true, detail: { value } }));
    }
  });
  scope.on(range, 'change', commit);
  scope.on(range, 'dblclick', () => set(origin, true, 'change'));

  // Held: the thumb grows and the bubble shows; past an end, the track stretches like rubber.
  let pointer: number | null = null;
  scope.on(range, 'pointerdown', (event) => {
    const down = event as PointerEvent;
    if (range.disabled || down.button !== 0) return;
    held = true;
    pointer = down.pointerId;
    root.setAttribute('data-mk-held', '');
  });
  scope.on(window, 'pointermove', (event) => {
    const move = event as PointerEvent;
    if (!held || move.pointerId !== pointer || reduced()) return;
    const box = track.getBoundingClientRect();
    const over = move.clientX > box.right ? move.clientX - box.right : move.clientX < box.left ? move.clientX - box.left : 0;
    const stretch = Math.min(1, Math.abs(over) / 80) * 0.04;
    gsap.set(track, { scaleX: 1 + stretch, transformOrigin: over > 0 ? '0% 50%' : '100% 50%' });
  });
  const release = (event: Event) => {
    if (!held || (event as PointerEvent).pointerId !== pointer) return;
    held = false;
    pointer = null;
    root.removeAttribute('data-mk-held');
    if (!reduced()) keep(gsap.to(track, { scaleX: 1, duration: 0.6, ease: 'elastic.out(1, 0.35)', clearProps: 'transform,transformOrigin' }));
  };
  scope.on(window, 'pointerup', release);
  scope.on(window, 'pointercancel', release);
  scope.add(() => {
    root.removeAttribute('data-mk-held');
    gsap.set(track, { clearProps: 'transform,transformOrigin' });
  });

  // − and +: a step per press, repeating while held.
  let repeat: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(repeat);
    if (repeat !== undefined) commit();
    repeat = undefined;
  };
  scope.add(() => clearTimeout(repeat));
  for (const [button, direction] of [[less, -1], [more, 1]] as const) {
    if (!button) continue;
    scope.on(button, 'pointerdown', (event) => {
      if (range.disabled || (event as PointerEvent).button !== 0) return;
      event.preventDefault();
      press(button);
      const tick = (delay: number) => {
        set(value + step * direction, true, 'input');
        repeat = setTimeout(() => tick(Math.max(50, delay * 0.8)), delay);
      };
      tick(400);
    });
    scope.on(button, 'pointerup', stop);
    scope.on(button, 'pointerleave', stop);
    scope.on(button, 'pointercancel', stop);
  }
  const form = range.form;
  if (form) scope.on(form, 'reset', () => setTimeout(() => set(Number(range.defaultValue), true, false)));

  describe();
  paint();

  return {
    setValue: (next, notify = false) => set(next, true, notify ? 'change' : false),
    reset: (notify = false) => set(origin, true, notify ? 'change' : false),
    get value() {
      return value;
    },
    destroy: () => scope.dispose(),
  };
}
