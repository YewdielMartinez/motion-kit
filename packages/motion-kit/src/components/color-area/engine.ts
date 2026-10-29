import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { numberFormat } from '../../core/dates';
import { CHANNEL_LABELS, areaBackground, channelText, formatColor, sameColor, toHex, toHsva, type Hsva } from '../../core/color';

/*
 * Color area: the saturation (x) × brightness (y) square at the current hue.
 * Pressing jumps the thumb there (swing glide, .35 s), then it follows the
 * pointer tightly (.1 s); release commits. Two visually hidden range inputs
 * (Saturación, Brillo) carry the value for assistive tech and the keyboard:
 * ←/→ saturation, ↑/↓ brightness, Shift ×10, PageUp/PageDown brightness ±10,
 * Home/End saturation min/max. Grabbing grows the thumb (click curve) and pops
 * a loupe with the colour, like color-slider; near the top edge the loupe flips
 * below the thumb ([data-mk-loupe-below]), so a panel that clips its content
 * (the color-picker popover) never cuts it. Vars: --mk-color-area,
 * --mk-color-thumb, --mk-color-x, --mk-color-y.
 */

export interface ColorAreaOptions {
  value?: string | Hsva;
  /** Accessible name of the group (default 'Color'). */
  label?: string;
  /** Default 1. */
  step?: number;
  name?: string;
  disabled?: boolean;
  onInput?: (value: string, color: Hsva) => void;
  onChange?: (value: string, color: Hsva) => void;
}

export interface ColorAreaInstance extends Instance {
  setColor(color: string | Hsva, notify?: boolean): void;
  readonly value: string;
  readonly color: Hsva;
}

/** Room the loupe needs above the thumb's centre (thumb half, gap, loupe), in px. */
const LOUPE_ROOM = 70;

const KEYS: Record<string, ['s' | 'v', number]> = {
  ArrowLeft: ['s', -1],
  ArrowRight: ['s', 1],
  ArrowUp: ['v', 1],
  ArrowDown: ['v', -1],
  PageUp: ['v', 10],
  PageDown: ['v', -10],
  Home: ['s', -Infinity],
  End: ['s', Infinity],
};

export function createColorArea(root: HTMLElement | null, options: ColorAreaOptions = {}): ColorAreaInstance {
  if (!root) return inert({ setColor() {}, value: '', color: { h: 0, s: 0, v: 0, a: 1 } });
  registerMotion();
  const scope = createScope();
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
  });
  scope.attr(root, 'style', root.getAttribute('style'));

  const step = options.step && options.step > 0 ? options.step : 1;
  let color = toHsva(options.value ?? 'hsl(0 100% 50%)');
  const format = numberFormat(root, { maximumFractionDigits: 0 });

  const made: Element[] = [];
  const surface = document.createElement('div');
  surface.dataset.mkColorAreaSurface = '';
  surface.setAttribute('role', 'group');
  surface.setAttribute('aria-label', options.label ?? 'Color');
  const thumb = document.createElement('span');
  thumb.dataset.mkColorThumb = '';
  thumb.setAttribute('aria-hidden', 'true');
  const loupe = document.createElement('span');
  loupe.dataset.mkColorLoupe = '';
  thumb.append(loupe);
  surface.append(thumb);
  const range = (axis: 'x' | 'y', label: string) => {
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'mk-sr-only';
    input.dataset.mkColorInput = axis;
    input.min = '0';
    input.max = '100';
    input.step = String(step);
    input.disabled = Boolean(options.disabled);
    input.setAttribute('aria-label', label);
    input.setAttribute('aria-roledescription', 'selector de color 2D');
    surface.append(input);
    return input;
  };
  const inputs = { x: range('x', CHANNEL_LABELS.saturation), y: range('y', CHANNEL_LABELS.brightness) };
  root.append(surface);
  made.push(surface);
  let hidden: HTMLInputElement | null = null;
  if (options.name) {
    hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = options.name;
    root.append(hidden);
    made.push(hidden);
  }
  scope.add(() => made.forEach((node) => node.remove()));
  scope.attr(root, 'data-mk-grabbing', null);
  scope.attr(root, 'data-mk-loupe-below', null);
  scope.attr(root, 'data-mk-ready', '');

  const snap = (n: number) => Math.min(100, Math.max(0, Math.round(n / step) * step));
  const shown = { x: 0, y: 0 };
  let glide: gsap.core.Tween | null = null;
  scope.add(() => {
    glide?.kill();
    gsap.killTweensOf([thumb, loupe]);
  });
  const place = () => {
    root.style.setProperty('--mk-color-x', String(Number(shown.x.toFixed(4))));
    root.style.setProperty('--mk-color-y', String(Number(shown.y.toFixed(4))));
  };
  const paint = (mode: 'set' | 'drag' | 'glide') => {
    const text = `${CHANNEL_LABELS.saturation} ${channelText('saturation', color.s, format)}, ${CHANNEL_LABELS.brightness.toLowerCase()} ${channelText('brightness', color.v, format)}`;
    root.style.setProperty('--mk-color-area', areaBackground(color.h));
    root.style.setProperty('--mk-color-thumb', formatColor(color, 'rgb'));
    inputs.x.value = String(color.s);
    inputs.y.value = String(color.v);
    for (const input of [inputs.x, inputs.y]) input.setAttribute('aria-valuetext', text);
    if (hidden) hidden.value = toHex(color);
    const target = { x: color.s / 100, y: 1 - color.v / 100 };
    const height = surface.getBoundingClientRect().height;
    root.toggleAttribute('data-mk-loupe-below', height > 0 && target.y * height < LOUPE_ROOM);
    glide?.kill();
    if (mode === 'set' || reduced()) {
      Object.assign(shown, target);
      place();
      return;
    }
    glide = gsap.to(shown, { ...target, duration: mode === 'drag' ? 0.1 : 0.35, ease: mode === 'drag' ? 'power3.out' : EASE.swatch, onUpdate: place });
  };

  const emit = (type: 'input' | 'change') => {
    const value = toHex(color);
    (type === 'input' ? options.onInput : options.onChange)?.(value, { ...color });
    root.dispatchEvent(new CustomEvent(`mk:${type}`, { bubbles: true, detail: { value, color: { ...color } } }));
  };

  let grabbed = false;
  const grab = (on: boolean) => {
    if (grabbed === on) return;
    grabbed = on;
    root.toggleAttribute('data-mk-grabbing', on);
    if (reduced()) return;
    keep(gsap.to(thumb, { scale: on ? 1.25 : 1, duration: 0.25, ease: EASE.click }));
    if (on) keep(gsap.fromTo(loupe, { scale: 0.6, opacity: 0, filter: 'blur(6px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: EASE.pop }));
    else keep(gsap.to(loupe, { scale: 0.8, opacity: 0, filter: 'blur(6px)', duration: 0.2, ease: 'power2.in' }));
  };

  const fromPoint = (event: PointerEvent) => {
    const rect = surface.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const s = ((event.clientX - rect.left) / rect.width) * 100;
    const v = (1 - (event.clientY - rect.top) / rect.height) * 100;
    color = { ...color, s: snap(s), v: snap(v) };
  };
  let dragging = false;
  scope.on(surface, 'pointerdown', (event) => {
    const down = event as PointerEvent;
    if (options.disabled || down.button !== 0 || down.target instanceof HTMLInputElement) return;
    down.preventDefault();
    try {
      surface.setPointerCapture(down.pointerId);
    } catch {
      // jsdom and synthetic events have no active pointer to capture.
    }
    dragging = true;
    grab(true);
    fromPoint(down);
    paint('glide');
    emit('input');
    inputs.x.focus({ preventScroll: true });
  });
  scope.on(surface, 'pointermove', (event) => {
    if (!dragging) return;
    fromPoint(event as PointerEvent);
    paint('drag');
    emit('input');
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    grab(false);
    emit('change');
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) scope.on(surface, type, release);

  for (const input of [inputs.x, inputs.y]) {
    scope.on(input, 'keydown', (event) => {
      const key = event as KeyboardEvent;
      const move = KEYS[key.key];
      if (!move || options.disabled) return;
      key.preventDefault();
      const [axis, amount] = move;
      const delta = Number.isFinite(amount) ? amount * step * (key.shiftKey ? 10 : 1) : amount;
      color = { ...color, [axis]: snap(Math.min(100, Math.max(0, color[axis] + delta))) };
      paint('glide');
      emit('input');
      emit('change');
    });
    // Assistive tech can set a range's value directly.
    scope.on(input, 'input', () => {
      color = { ...color, s: snap(Number(inputs.x.value)), v: snap(Number(inputs.y.value)) };
      paint('glide');
      emit('input');
    });
    scope.on(input, 'change', () => emit('change'));
  }

  paint('set');

  return {
    setColor(next, notify = true) {
      if (scope.disposed) return;
      const target = toHsva(next, color);
      if (sameColor(target, color) && target.h === color.h) return;
      color = target;
      paint('glide');
      if (notify) {
        emit('input');
        emit('change');
      }
    },
    get value() {
      return toHex(color);
    },
    get color() {
      return { ...color };
    },
    destroy: () => scope.dispose(),
  };
}
