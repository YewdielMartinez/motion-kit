import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { formatColor, parseColor, sameColor, toHex, toHsva, type ColorFormat, type Hsva } from '../../core/color';
import { shake } from '../../motion/micro';

/*
 * Color field: a text input that takes any colour parseColor reads (hex, rgb(),
 * hsl()) beside a swatch. While typing, a readable colour paints the swatch
 * (CSS transition .25 s). Enter or blur commits: a valid colour is rewritten in
 * `format` and the swatch pops (pop curve); an invalid or empty text shakes the
 * field, goes back to the last valid colour and a polite status says
 * "Color no válido". Escape puts the last colour back. Without `alpha`, colours
 * are committed opaque. Var: --mk-color-swatch.
 */

export interface ColorFieldOptions {
  value?: string | Hsva;
  format?: ColorFormat;
  /** Keep transparency (default false: committed colours are opaque). */
  alpha?: boolean;
  /** aria-label when the input has no label of its own (default 'Color'). */
  label?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange?: (value: string, color: Hsva) => void;
}

export interface ColorFieldInstance extends Instance {
  setColor(color: string | Hsva, notify?: boolean): void;
  readonly value: string;
  readonly color: Hsva;
}

export function createColorField(root: HTMLElement | null, options: ColorFieldOptions = {}): ColorFieldInstance {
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

  const format: ColorFormat = options.format === 'rgb' || options.format === 'hsl' ? options.format : 'hex';
  const alpha = Boolean(options.alpha);

  let input = root.querySelector('input');
  if (!input) {
    input = document.createElement('input');
    input.type = 'text';
    root.append(input);
    const created = input;
    scope.add(() => created.remove());
  }
  const field = input;
  const original = field.value;
  scope.add(() => {
    field.value = original;
  });
  scope.attr(field, 'data-mk-color-text', '');
  scope.attr(field, 'autocomplete', 'off');
  scope.attr(field, 'spellcheck', 'false');
  scope.attr(field, 'autocapitalize', 'off');
  if (options.name) scope.attr(field, 'name', options.name);
  if (options.disabled) scope.attr(field, 'disabled', '');
  if (options.readOnly) scope.attr(field, 'readonly', '');
  const labelled = field.closest('label') || field.labels?.length || field.hasAttribute('aria-label') || field.hasAttribute('aria-labelledby');
  if (!labelled) scope.attr(field, 'aria-label', options.label ?? 'Color');

  const swatch = document.createElement('span');
  swatch.dataset.mkColorSwatch = '';
  swatch.setAttribute('aria-hidden', 'true');
  field.before(swatch);
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.dataset.mkColorStatus = '';
  status.setAttribute('role', 'status');
  root.append(status);
  scope.add(() => {
    swatch.remove();
    status.remove();
    gsap.killTweensOf(swatch);
  });
  scope.attr(root, 'data-mk-unparsed', null);
  scope.attr(root, 'data-mk-ready', '');

  const opaque = (color: Hsva) => (alpha ? color : { ...color, a: 1 });
  let color = opaque(toHsva(options.value ?? (field.value || undefined), { h: 0, s: 0, v: 0, a: 1 }));
  const text = () => formatColor(color, format);
  const paintSwatch = (shown: Hsva) => root.style.setProperty('--mk-color-swatch', formatColor(shown, 'rgb'));
  const pop = () => {
    if (!reduced()) keep(gsap.fromTo(swatch, { scale: 1.18 }, { scale: 1, duration: 0.3, ease: EASE.pop, clearProps: 'scale,transform' }));
  };
  const emit = () => {
    const value = toHex(color);
    options.onChange?.(value, { ...color });
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value, color: { ...color } } }));
  };

  field.value = text();
  paintSwatch(color);

  scope.on(field, 'input', () => {
    const parsed = parseColor(field.value, color.h);
    if (parsed) paintSwatch(opaque(parsed));
    root.toggleAttribute('data-mk-unparsed', !parsed && field.value.trim() !== '');
  });

  const commit = () => {
    const parsed = parseColor(field.value, color.h);
    root.removeAttribute('data-mk-unparsed');
    if (!parsed) {
      keep(shake(root));
      field.value = text();
      paintSwatch(color);
      status.textContent = 'Color no válido';
      return;
    }
    const next = opaque(parsed);
    const changed = !sameColor(next, color);
    color = next;
    field.value = text();
    paintSwatch(color);
    status.textContent = '';
    if (!changed) return;
    pop();
    emit();
  };
  scope.on(field, 'blur', commit);
  scope.on(field, 'keydown', (event) => {
    const key = (event as KeyboardEvent).key;
    if (key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (key === 'Escape' && field.value !== text()) {
      event.preventDefault();
      field.value = text();
      paintSwatch(color);
      root.removeAttribute('data-mk-unparsed');
    }
  });

  return {
    setColor(next, notify = true) {
      if (scope.disposed) return;
      const target = opaque(toHsva(next, color));
      const changed = !sameColor(target, color);
      color = target;
      field.value = text();
      paintSwatch(color);
      root.removeAttribute('data-mk-unparsed');
      if (!changed) return;
      pop();
      if (notify) emit();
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
