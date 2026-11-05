import { gsap, EASE, ELASTIC, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { rollDigits } from '../../motion/micro';

/*
 * Stretch slider: an elastic slider on a native <input type="range"> (keyboard,
 * assistive tech and forms come from the platform; the input is invisible but
 * focusable and covers the rail). The engine handles the pointer itself so it
 * can follow it past the ends: inside the range the value and the fill follow
 * the pointer at once; past an end the track stretches towards the pointer with
 * rubber-band resistance (tanh decay up to `maxOverflow` px), thins to ~0.8 and
 * pushes and grows that end's icon. Letting go springs it back with an elastic
 * overshoot (ELASTIC). Hover, drag and focus thicken the track (CSS). The value
 * rolls its digits (rollDigits); stepped mode draws ticks, glides to each step
 * on the swatch curve (.38,.49,0,1.5) with a small tick bounce. A key press at a
 * bound gives a short stretch nudge. Everything drawn comes from CSS variables
 * on the root: --mk-stretch-ratio, -left, -right (px), -sy, -left-s, -right-s.
 * Parts: [data-mk-part="rail|track|fill|ticks|value|icon"], icons carry
 * data-mk-side="left|right" (authored ones are used as they are).
 */

export interface StretchSliderOptions {
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Granularity of the value (default 1). */
  step?: number;
  /** Start value (default: the authored input's value, else the middle). */
  value?: number;
  /** Snap to `stepSize` steps with ticks and a small bounce per step. */
  isStepped?: boolean;
  /** Step of the stepped mode (default 10). */
  stepSize?: number;
  /** Material Symbols ligature for the start icon (e.g. "volume_mute"). */
  leftIcon?: string;
  /** Material Symbols ligature for the end icon (e.g. "volume_up"). */
  rightIcon?: string;
  /** Furthest the track stretches past an end, in px (default 50; 0 turns it off). */
  maxOverflow?: number;
  /** Show the value (default true). */
  showValue?: boolean;
  /** Beside the track (default) or above it, following the fill. */
  valuePosition?: 'side' | 'top';
  /** Form name of the input. */
  name?: string;
  /** Accessible name of the input. */
  label?: string;
  disabled?: boolean;
  /** Text of the value and aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Track colour (default --mk-surface-4). */
  trackColor?: string;
  /** Fill colour (default --mk-accent). */
  fillColor?: string;
  /** Icon colour (default --mk-muted). */
  iconColor?: string;
  /** Resting track thickness (number = px; default 8px). */
  height?: number | string;
  /** Thickness on hover, drag and focus (default 16px). */
  activeHeight?: number | string;
  /** Every change of the value (drag, keys). */
  onChange?: (value: number) => void;
  /** The value settled: pointer released, key or setValue. */
  onCommit?: (value: number) => void;
}

export interface StretchSliderInstance extends Instance {
  /** Glide to `value`; `notify` (default true) calls onChange / onCommit. */
  setValue(value: number, notify?: boolean): void;
  readonly value: number;
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** A length option: numbers (or numeric strings) are px. */
const length = (value: unknown) => {
  if (finite(value)) return `${value}px`;
  if (typeof value !== 'string' || !value.trim()) return null;
  return Number.isFinite(Number(value)) ? `${Number(value)}px` : value.trim();
};
const DOWN = new Set(['ArrowLeft', 'ArrowDown', 'PageDown', 'Home']);
const UP = new Set(['ArrowRight', 'ArrowUp', 'PageUp', 'End']);

export function createStretchSlider(root: HTMLElement | null, options: StretchSliderOptions = {}): StretchSliderInstance {
  if (!root) return inert({ setValue() {}, value: 0 });
  registerMotion();
  const scope = createScope();

  const min = finite(options.min) ? options.min : 0;
  const max = finite(options.max) && options.max > min ? options.max : min + 100;
  const stepped = options.isStepped === true;
  const fine = finite(options.step) && options.step > 0 ? options.step : 1;
  const step = stepped ? (finite(options.stepSize) && options.stepSize > 0 ? options.stepSize : 10) : fine;
  const places = Math.min(10, Math.max(decimals(step), decimals(min)));
  const fix = (n: number) => Number(n.toFixed(places));
  const upper = Math.min(max, fix(min + Math.floor((max - min) / step + 1e-9) * step));
  const snap = (n: number) => clamp(fix(min + Math.round((n - min) / step) * step), min, upper);
  const span = max - min;
  const ratioOf = (n: number) => (n - min) / span;
  const overflow = finite(options.maxOverflow) && options.maxOverflow >= 0 ? options.maxOverflow : 50;
  const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: places });
  const format = (n: number) => (options.formatValue ? options.formatValue(n) : numbers.format(n));

  // CSS variables written on the root; destroy removes exactly these.
  const originalStyle = root.getAttribute('style');
  const vars = new Set<string>();
  const setVar = (name: string, value: string) => {
    vars.add(name);
    root.style.setProperty(name, value);
  };
  scope.add(() => {
    for (const name of vars) root.style.removeProperty(name);
    // Untouched otherwise: put the authored text back exactly.
    const probe = document.createElement('span');
    if (originalStyle !== null) probe.setAttribute('style', originalStyle);
    if (probe.style.cssText === root.style.cssText) {
      if (originalStyle === null) root.removeAttribute('style');
      else root.setAttribute('style', originalStyle);
    }
  });

  // The input: authored (anywhere inside) or made. Values come back last.
  const authored = root.querySelector<HTMLInputElement>('input[type="range"]');
  const input = authored ?? document.createElement('input');
  const inputValue = input.value;
  scope.add(() => {
    if (authored) authored.value = inputValue;
  });

  const made: Element[] = [];
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, part: string, parent: Element) => {
    const element = document.createElement(tag);
    element.dataset.mkPart = part;
    parent.append(element);
    made.push(element);
    return element;
  };
  // The rail: authored (React renders it around the input) or made.
  const rail = root.querySelector<HTMLElement>(':scope > [data-mk-part="rail"]') ?? make('div', 'rail', root);
  if (authored && authored.parentElement !== rail) {
    const place = { parent: authored.parentNode, next: authored.nextSibling };
    scope.add(() => {
      if (place.parent && place.next && place.next.parentNode !== place.parent) place.parent.appendChild(authored);
      else place.parent?.insertBefore(authored, place.next);
    });
  }
  if (!authored) {
    input.type = 'range';
    scope.add(() => input.remove());
  }
  const track = make('span', 'track', rail);
  track.setAttribute('aria-hidden', 'true');
  const fill = make('span', 'fill', track);
  rail.prepend(track);
  rail.append(input);

  const icon = (side: 'left' | 'right', name: string | undefined) => {
    if (root.querySelector(`:scope > [data-mk-part="icon"][data-mk-side="${side}"]`) || !name) return;
    const element = make('span', 'icon', root);
    element.dataset.mkSide = side;
    element.setAttribute('aria-hidden', 'true');
    const glyph = document.createElement('span');
    glyph.className = 'mk-icon';
    glyph.textContent = name;
    element.append(glyph);
  };
  icon('left', options.leftIcon);
  icon('right', options.rightIcon);

  // The value is drawn for the eye; the input announces it (aria-valuetext).
  const output = options.showValue === false ? null : make('span', 'value', root);
  output?.setAttribute('aria-hidden', 'true');

  // Stepped: a dot per inner step (when they fit).
  const count = Math.round((upper - min) / step);
  const ticks: Array<{ dot: HTMLElement; value: number }> = [];
  if (stepped && count > 1 && count <= 40) {
    const layer = make('span', 'ticks', rail);
    layer.setAttribute('aria-hidden', 'true');
    rail.insertBefore(layer, input);
    for (let i = 1; i < count; i++) {
      const dot = document.createElement('span');
      const at = fix(min + i * step);
      dot.style.left = `${(ratioOf(at) * 100).toFixed(3)}%`;
      layer.append(dot);
      ticks.push({ dot, value: at });
    }
  }
  scope.add(() => made.forEach((element) => element.remove()));

  scope.attr(input, 'min', String(min));
  scope.attr(input, 'max', String(max));
  scope.attr(input, 'step', String(step));
  if (options.name) scope.attr(input, 'name', options.name);
  if (options.label && !input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) scope.attr(input, 'aria-label', options.label);
  if (options.disabled) scope.attr(input, 'disabled', '');
  scope.attr(input, 'data-mk-stretch-input', '');
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-value-position', options.valuePosition === 'top' ? 'top' : 'side');
  if (stepped) scope.attr(root, 'data-mk-stepped', '');

  const colours: Array<[string, unknown]> = [
    ['--mk-stretch-track', options.trackColor],
    ['--mk-stretch-fill', options.fillColor],
    ['--mk-stretch-icon', options.iconColor],
  ];
  for (const [name, value] of colours) if (typeof value === 'string' && value.trim()) setVar(name, value.trim());
  const thin = length(options.height);
  const thick = length(options.activeHeight);
  if (thin) setVar('--mk-stretch-height', thin);
  if (thick) setVar('--mk-stretch-height-active', thick);

  const written = input.getAttribute('value');
  const start = snap(finite(options.value) ? options.value : written !== null && written.trim() !== '' && Number.isFinite(Number(written)) ? Number(written) : min + span / 2);
  // Form reset returns to the start when nothing was authored.
  if (written === null) scope.attr(input, 'value', String(start));
  input.value = String(start);
  let value = start;
  let committed = start;

  /** What is drawn; it trails `value` while gliding and springs on its own. */
  const shown = { ratio: ratioOf(start), left: 0, right: 0, squash: 0, pulse: 0, ls: 1, rs: 1, lb: 1, rb: 1 };
  const draw = () => {
    setVar('--mk-stretch-ratio', shown.ratio.toFixed(4));
    setVar('--mk-stretch-left', `${shown.left.toFixed(2)}px`);
    setVar('--mk-stretch-right', `${shown.right.toFixed(2)}px`);
    setVar('--mk-stretch-sy', ((1 - 0.2 * shown.squash) * (1 + shown.pulse)).toFixed(4));
    setVar('--mk-stretch-left-s', (shown.ls * shown.lb).toFixed(4));
    setVar('--mk-stretch-right-s', (shown.rs * shown.rb).toFixed(4));
    // 0…1 of the stretch on the right: the side value makes room for the pushed icon.
    setVar('--mk-stretch-right-amount', overflow ? clamp(shown.right / overflow, 0, 1).toFixed(4) : '0');
  };

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  let glide: gsap.core.Tween | null = null;
  let spring: gsap.core.Animation | null = null;
  let rollTimer: ReturnType<typeof setTimeout> | undefined;
  scope.add(() => {
    clearTimeout(rollTimer);
    glide?.kill();
    spring?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf(shown);
    gsap.killTweensOf(ticks.map(({ dot }) => dot));
  });

  type Move = 'set' | 'follow' | 'tick' | 'glide';
  const moveTo = (ratio: number, how: Move) => {
    glide?.kill();
    glide = null;
    if (how === 'set' || reduced()) {
      shown.ratio = ratio;
      draw();
      return;
    }
    const timing = how === 'follow' ? { duration: 0.16, ease: 'power3.out' } : how === 'tick' ? { duration: 0.32, ease: EASE.swatch } : { duration: 0.45, ease: EASE.swatch };
    glide = gsap.to(shown, { ratio, ...timing, onUpdate: draw });
  };

  // The value text rolls; while dragging at most every 90 ms, so the digits stay legible.
  let rolledAt = 0;
  const showText = (direction: 1 | -1, quick: boolean) => {
    if (!output) return;
    clearTimeout(rollTimer);
    const run = () => {
      if (scope.disposed) return;
      rolledAt = performance.now();
      keep(rollDigits(output, format(value), direction, quick ? 0.24 : 0.4));
    };
    const wait = quick ? 90 - (performance.now() - rolledAt) : 0;
    if (wait > 0) rollTimer = setTimeout(run, wait);
    else run();
  };

  const paintTicks = (bounce: boolean) => {
    for (const { dot, value: at } of ticks) {
      const on = at <= value;
      if (dot.hasAttribute('data-mk-on') !== on) dot.toggleAttribute('data-mk-on', on);
      if (bounce && at === value && !reduced()) keep(gsap.fromTo(dot, { scale: 2 }, { scale: 1, duration: 0.45, ease: EASE.click, overwrite: 'auto' }));
    }
  };

  const bumpIcon = (side: 'lb' | 'rb') => {
    if (reduced()) return;
    keep(gsap.fromTo(shown, { [side]: 1.28 }, { [side]: 1, duration: 0.6, ease: ELASTIC, onUpdate: draw, overwrite: false }));
  };

  /** Take a new value; true when it changed. The drawing is the caller's. */
  const update = (next: number, source: 'drag' | 'key' | 'api') => {
    const before = value;
    value = snap(next);
    if (input.value !== String(value)) input.value = String(value);
    if (options.formatValue) scope.attr(input, 'aria-valuetext', format(value));
    root.toggleAttribute('data-mk-at-min', value === min);
    root.toggleAttribute('data-mk-at-max', value === upper);
    if (value === before) return false;
    showText(value > before ? 1 : -1, source === 'drag' && !stepped);
    paintTicks(source !== 'api');
    if (stepped && source !== 'api' && !reduced()) keep(gsap.fromTo(shown, { pulse: 0.22 }, { pulse: 0, duration: 0.42, ease: EASE.click, onUpdate: draw, overwrite: false }));
    if (value === upper) bumpIcon('rb');
    if (value === min) bumpIcon('lb');
    return true;
  };
  scope.add(() => {
    root.removeAttribute('data-mk-at-min');
    root.removeAttribute('data-mk-at-max');
  });

  let internal = false;
  const native = (type: 'input' | 'change') => {
    internal = true;
    input.dispatchEvent(new Event(type, { bubbles: true }));
    internal = false;
  };
  const emitInput = () => {
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:input', { bubbles: true, detail: { value } }));
  };
  const commit = () => {
    if (value === committed) return;
    const previous = committed;
    committed = value;
    options.onCommit?.(value);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value, previous } }));
  };

  // Past an end: the track lengthens towards the pointer with resistance and thins.
  const stretch = (over: number) => {
    if (reduced() || overflow === 0) return;
    const pull = overflow * Math.tanh(over / (overflow * 1.6));
    const amount = Math.abs(pull) / overflow;
    shown.left = pull < 0 ? -pull : 0;
    shown.right = pull > 0 ? pull : 0;
    shown.squash = amount;
    shown.ls = 1 + (pull < 0 ? amount * 0.3 : 0);
    shown.rs = 1 + (pull > 0 ? amount * 0.3 : 0);
    const edge = pull < 0 ? 'left' : pull > 0 ? 'right' : null;
    if (root.getAttribute('data-mk-edge') !== edge) {
      if (edge) root.setAttribute('data-mk-edge', edge);
      else root.removeAttribute('data-mk-edge');
    }
    draw();
  };
  const springBack = () => {
    spring?.kill();
    spring = null;
    root.removeAttribute('data-mk-edge');
    if (!shown.left && !shown.right && !shown.squash && shown.ls === 1 && shown.rs === 1) return;
    if (reduced()) {
      Object.assign(shown, { left: 0, right: 0, squash: 0, ls: 1, rs: 1 });
      draw();
      return;
    }
    spring = gsap.to(shown, { left: 0, right: 0, squash: 0, ls: 1, rs: 1, duration: 0.95, ease: ELASTIC, onUpdate: draw });
  };
  /** A key pushed against a bound: a short stretch that springs back. */
  const nudge = (side: 'left' | 'right') => {
    if (reduced() || overflow === 0 || drag) return;
    spring?.kill();
    const reach = Math.min(overflow * 0.4, 20);
    const scale = side === 'left' ? 'ls' : 'rs';
    spring = gsap
      .timeline({ onUpdate: draw })
      .to(shown, { [side]: reach, squash: 0.4, [scale]: 1.14, duration: 0.12, ease: 'power2.out' })
      .to(shown, { [side]: 0, squash: 0, [scale]: 1, duration: 0.85, ease: ELASTIC });
  };

  // Keyboard focus shows a ring; focus taken by a press does not (a prevented press
  // makes the browser's :focus-visible match, so the engine tracks it itself).
  let pointerFocus = false;
  scope.on(input, 'focus', () => {
    if (!pointerFocus && input.matches(':focus-visible')) root.setAttribute('data-mk-focus', '');
  });
  scope.on(input, 'blur', () => root.removeAttribute('data-mk-focus'));
  scope.add(() => root.removeAttribute('data-mk-focus'));

  // The pointer: the rail captures it, so the drag goes on outside.
  let drag: { id: number; rect: DOMRect } | null = null;
  scope.attr(root, 'data-mk-dragging', null);
  const follow = (clientX: number, first: boolean) => {
    if (!drag) return;
    const { rect } = drag;
    const x = clientX - rect.left;
    const width = rect.width || 1;
    const raw = clamp(x / width, 0, 1);
    const changed = update(min + raw * span, 'drag');
    const target = stepped ? ratioOf(value) : raw;
    if (first) moveTo(target, stepped ? 'tick' : 'follow');
    else if (stepped) {
      if (changed) moveTo(target, 'tick');
    } else if (glide?.isActive()) moveTo(target, 'follow');
    else moveTo(target, 'set');
    stretch(x < 0 ? x : x > width ? x - width : 0);
    if (changed) {
      native('input');
      emitInput();
    }
  };
  scope.on(rail, 'pointerdown', (event) => {
    const down = event as PointerEvent;
    if (input.disabled || down.button !== 0 || drag) return;
    down.preventDefault();
    pointerFocus = true;
    input.focus({ preventScroll: true });
    pointerFocus = false;
    root.removeAttribute('data-mk-focus');
    try {
      rail.setPointerCapture(down.pointerId);
    } catch {
      // Synthetic events have no active pointer to capture.
    }
    spring?.kill();
    spring = null;
    drag = { id: down.pointerId, rect: rail.getBoundingClientRect() };
    root.setAttribute('data-mk-dragging', '');
    follow(down.clientX, true);
  });
  scope.on(rail, 'pointermove', (event) => {
    const move = event as PointerEvent;
    if (drag && move.pointerId === drag.id) follow(move.clientX, false);
  });
  const release = (event: Event) => {
    const up = event as PointerEvent;
    if (!drag || up.pointerId !== drag.id) return;
    const id = drag.id;
    drag = null;
    try {
      if (rail.hasPointerCapture?.(id)) rail.releasePointerCapture(id);
    } catch {
      // Already released.
    }
    root.removeAttribute('data-mk-dragging');
    springBack();
    if (!stepped) moveTo(ratioOf(value), 'follow');
    if (value !== committed) native('change');
    commit();
  };
  scope.on(rail, 'pointerup', release);
  scope.on(rail, 'pointercancel', release);
  scope.on(rail, 'lostpointercapture', release);
  scope.add(() => {
    if (drag) {
      try {
        if (rail.hasPointerCapture?.(drag.id)) rail.releasePointerCapture(drag.id);
      } catch {
        // Already released.
      }
    }
    drag = null;
    root.removeAttribute('data-mk-edge');
  });

  // Keys (and assistive tech) move the native input; we glide after it.
  scope.on(input, 'input', () => {
    if (internal) return;
    const n = Number(input.value);
    if (!Number.isFinite(n)) return;
    const changed = update(n, 'key');
    moveTo(ratioOf(value), 'glide');
    if (changed) emitInput();
  });
  scope.on(input, 'change', () => {
    if (!internal) commit();
  });
  scope.on(input, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    if (input.disabled) return;
    if (DOWN.has(key) || UP.has(key)) root.setAttribute('data-mk-focus', '');
    if (DOWN.has(key) && value <= min) nudge('left');
    else if (UP.has(key) && value >= upper) nudge('right');
  });

  const form = input.form;
  if (form) {
    scope.on(form, 'reset', (event) => {
      // The native reset writes the default value after its listeners: read it next.
      scope.timeout(() => {
        if (scope.disposed || event.defaultPrevented) return;
        update(Number(input.value), 'api');
        committed = value;
        moveTo(ratioOf(value), 'glide');
      }, 0);
    });
  }

  update(start, 'api');
  if (output) output.textContent = format(value);
  paintTicks(false);
  draw();

  return {
    setValue(next, notify = true) {
      if (scope.disposed || !finite(next)) return;
      const changed = update(next, 'api');
      if (!changed) return;
      // The pointer owns the drawing while it drags (a controlled parent echoing it).
      if (!drag) moveTo(ratioOf(value), 'glide');
      if (notify) {
        emitInput();
        commit();
      }
    },
    get value() {
      return value;
    },
    destroy: () => scope.dispose(),
  };
}
