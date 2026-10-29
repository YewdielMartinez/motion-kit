import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { numberFormat } from '../../core/dates';
import {
  CHANNEL_LABELS, CHANNEL_RANGE, channelGradient, channelText, formatColor, getChannel, sameColor, setChannel, toHex, toHsva,
  type ColorChannel, type Hsva,
} from '../../core/color';
import { rollDigits } from '../../motion/micro';

/*
 * Color slider: one channel of a colour on a native <input type="range">
 * (keyboard, touch and forms from the platform; its thumb is transparent). The
 * engine paints the track (that channel's gradient at the current colour, alpha
 * over a checkerboard) and a round thumb filled with the colour, moved by a GSAP
 * proxy: tight while dragging (.1 s), Melonmind's swing for keys and setColor
 * (.35 s, .38,.49,0,1.5). Grabbing grows the thumb on the click curve and pops a
 * loupe with the colour above it. Parts: [data-mk-color-track],
 * input[data-mk-color-input], [data-mk-color-thumb] > [data-mk-color-loupe],
 * output[data-mk-color-output]. Vars: --mk-color-track, --mk-color-thumb, --mk-color-pos.
 */

export interface ColorSliderOptions {
  /** Channel this slider edits (default 'hue'). */
  channel?: ColorChannel;
  /** Any CSS colour parseColor reads, or HSVA (default 'hsl(0 100% 50%)'). */
  value?: string | Hsva;
  /** Accessible name (default: the channel's Spanish name). */
  label?: string;
  orientation?: 'horizontal' | 'vertical';
  /** Default 1 (alpha .01). */
  step?: number;
  /** Shows the value ("210°", "64 %") in an <output>. */
  showValue?: boolean;
  /** Form name: a hidden input submits the hex. */
  name?: string;
  disabled?: boolean;
  /** Every move. */
  onInput?: (value: string, color: Hsva) => void;
  /** Committed (release, key). */
  onChange?: (value: string, color: Hsva) => void;
}

export interface ColorSliderInstance extends Instance {
  /** Another control changed the colour; `notify` false keeps callbacks quiet. */
  setColor(color: string | Hsva, notify?: boolean): void;
  /** Hex (#rrggbb, #rrggbbaa when translucent). */
  readonly value: string;
  readonly color: Hsva;
}

export function createColorSlider(root: HTMLElement | null, options: ColorSliderOptions = {}): ColorSliderInstance {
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

  const channel: ColorChannel = options.channel && options.channel in CHANNEL_RANGE ? options.channel : 'hue';
  const [min, max] = CHANNEL_RANGE[channel];
  const step = options.step && options.step > 0 ? options.step : channel === 'alpha' ? 0.01 : 1;
  const vertical = options.orientation === 'vertical';
  let color = toHsva(options.value ?? 'hsl(0 100% 50%)');
  const format = numberFormat(root, { maximumFractionDigits: 0 });

  const made: Element[] = [];
  const part = <T extends HTMLElement>(parent: HTMLElement, selector: string, create: () => T): T => {
    const found = parent.querySelector<T>(selector);
    if (found) return found;
    const element = create();
    made.push(element);
    return element;
  };
  const track = part(root, '[data-mk-color-track]', () => {
    const element = document.createElement('div');
    element.dataset.mkColorTrack = '';
    root.append(element);
    return element;
  });
  const input = part(track, 'input[data-mk-color-input]', () => {
    const element = document.createElement('input');
    element.type = 'range';
    element.dataset.mkColorInput = '';
    track.append(element);
    return element;
  });
  const thumb = part(track, '[data-mk-color-thumb]', () => {
    const element = document.createElement('span');
    element.dataset.mkColorThumb = '';
    element.setAttribute('aria-hidden', 'true');
    track.append(element);
    return element;
  });
  const loupe = part(thumb, '[data-mk-color-loupe]', () => {
    const element = document.createElement('span');
    element.dataset.mkColorLoupe = '';
    thumb.append(element);
    return element;
  });
  const output = options.showValue
    ? part(root, 'output[data-mk-color-output]', () => {
        const element = document.createElement('output');
        element.dataset.mkColorOutput = '';
        track.after(element);
        return element;
      })
    : null;
  const hidden = options.name
    ? (() => {
        const element = document.createElement('input');
        element.type = 'hidden';
        element.name = options.name!;
        root.append(element);
        made.push(element);
        return element;
      })()
    : null;
  scope.add(() => made.forEach((node) => node.remove()));
  // Authored parts keep their own text and value.
  const outputText = output?.textContent ?? '';
  const inputValue = input.value;
  scope.add(() => {
    if (output?.isConnected) output.textContent = outputText;
    if (input.isConnected) input.value = inputValue;
  });

  scope.attr(input, 'min', String(min));
  scope.attr(input, 'max', String(max));
  scope.attr(input, 'step', String(step));
  scope.attr(input, 'aria-label', options.label ?? CHANNEL_LABELS[channel]);
  scope.attr(input, 'aria-orientation', vertical ? 'vertical' : 'horizontal');
  scope.attr(input, 'aria-valuetext', null);
  if (options.disabled) scope.attr(input, 'disabled', '');
  scope.attr(root, 'data-mk-channel', channel);
  scope.attr(root, 'data-mk-orientation', vertical ? 'vertical' : 'horizontal');
  scope.attr(root, 'data-mk-grabbing', null);
  scope.attr(root, 'data-mk-ready', '');

  const shown = { pos: 0 };
  let glide: gsap.core.Tween | null = null;
  scope.add(() => {
    glide?.kill();
    gsap.killTweensOf([thumb, loupe]);
  });
  const place = () => root.style.setProperty('--mk-color-pos', String(Number(shown.pos.toFixed(4))));
  const paint = (mode: 'set' | 'drag' | 'glide') => {
    const value = getChannel(color, channel);
    const ratio = max > min ? (value - min) / (max - min) : 0;
    const text = channelText(channel, value, format);
    root.style.setProperty('--mk-color-track', channelGradient(color, channel, vertical ? 'to top' : 'to right'));
    root.style.setProperty('--mk-color-thumb', formatColor(color, 'rgb'));
    if (document.activeElement !== input || mode !== 'drag') input.value = String(Number(value.toFixed(2)));
    input.setAttribute('aria-valuetext', text);
    if (output) {
      if (mode === 'glide' && !reduced()) keep(rollDigits(output, text, ratio >= shown.pos ? 1 : -1, 0.28));
      else output.textContent = text;
    }
    if (hidden) hidden.value = toHex(color);
    glide?.kill();
    if (mode === 'set' || reduced()) {
      shown.pos = ratio;
      place();
      return;
    }
    glide = gsap.to(shown, { pos: ratio, duration: mode === 'drag' ? 0.1 : 0.35, ease: mode === 'drag' ? 'power3.out' : EASE.swatch, onUpdate: place });
  };

  const emit = (type: 'input' | 'change') => {
    const value = toHex(color);
    (type === 'input' ? options.onInput : options.onChange)?.(value, { ...color });
    root.dispatchEvent(new CustomEvent(`mk:${type}`, { bubbles: true, detail: { value, color: { ...color } } }));
  };

  let dragging = false;
  const grab = (on: boolean) => {
    if (dragging === on) return;
    dragging = on;
    root.toggleAttribute('data-mk-grabbing', on);
    if (reduced()) return;
    keep(gsap.to(thumb, { scale: on ? 1.2 : 1, duration: 0.25, ease: EASE.click }));
    if (on) keep(gsap.fromTo(loupe, { scale: 0.6, opacity: 0, filter: 'blur(6px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: EASE.pop }));
    else keep(gsap.to(loupe, { scale: 0.8, opacity: 0, filter: 'blur(6px)', duration: 0.2, ease: 'power2.in' }));
  };

  scope.on(input, 'input', () => {
    color = setChannel(color, channel, Number(input.value));
    paint(dragging ? 'drag' : 'glide');
    emit('input');
  });
  scope.on(input, 'change', () => emit('change'));
  scope.on(input, 'pointerdown', () => {
    if (!input.disabled) grab(true);
  });
  scope.on(window, 'pointerup', () => grab(false));
  scope.on(window, 'pointercancel', () => grab(false));
  scope.on(input, 'blur', () => grab(false));
  scope.add(() => {
    gsap.set([thumb, loupe], { clearProps: 'scale,opacity,filter,transform' });
  });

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
