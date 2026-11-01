import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope, type Scope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press, rollDigits } from '../../motion/micro';

export interface NumericOptions {
  min?: number; max?: number; step?: number; value?: number; defaultValue?: number; label?: string;
  name?: string; disabled?: boolean; error?: string; formatValue?: (value: number) => string;
  onInput?: (value: number) => void; onChange?: (value: number) => void;
}
export interface NumericInstance extends Instance { readonly value: number; setValue(value: number, notify?: boolean): void; reset(notify?: boolean): void }
export interface NumericParts { root: HTMLElement; track: HTMLElement; thumb: HTMLElement; scope: Scope; keep(effect: gsap.core.Animation | null): void }
export interface NumericDesign {
  prefix: string; label: string; min: number; max: number; value: number;
  format(value: number): string;
  decorate?(parts: NumericParts): ((ratio: number, value: number, animate: boolean) => void) | void;
}
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
let sequence = 0;

/** Private renderer: transparent native range over an immediate visual track. */
export function createNumericRange(root: HTMLElement | null, options: NumericOptions, design: NumericDesign): NumericInstance {
  if (!root) return inert({ value: design.value, setValue() {}, reset() {} });
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (effect: gsap.core.Animation | null) => {
    for (const prior of effects) if (prior.totalProgress() === 1) effects.delete(prior);
    if (effect) effects.add(effect);
  };
  scope.add(() => { effects.forEach((effect) => effect.kill()); effects.clear(); });
  const min = finite(options.min) ? options.min : design.min;
  const max = finite(options.max) && options.max > min ? options.max : Math.max(min + 1, design.max);
  const step = finite(options.step) && options.step > 0 ? options.step : 1;
  const lastStep = Math.max(0, Math.floor((max - min) / step + 1e-8));
  const snap = (n: number) => Number((min + Math.max(0, Math.min(lastStep, Math.round((n - min) / step))) * step).toFixed(8));
  const initial = snap(finite(options.defaultValue) ? options.defaultValue : finite(options.value) ? options.value : design.value);
  let value = snap(finite(options.value) ? options.value : initial); let committed = value; let held = false;
  const prefix = design.prefix;
  const part = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element, name: string) => {
    const el = document.createElement(tag); el.setAttribute(`data-mk-${prefix}-${name}`, ''); parent.append(el); return el;
  };
  const shell = part('div', root, 'body');
  scope.add(() => shell.remove());
  const header = part('div', shell, 'header');
  const label = part('label', header, 'label');
  label.textContent = options.label ?? design.label;
  const output = part('output', header, 'output');
  output.setAttribute('aria-hidden', 'true');
  const track = part('div', shell, 'track');
  const thumb = part('span', track, 'thumb');
  thumb.setAttribute('aria-hidden', 'true');
  const input = part('input', track, 'input');
  input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step);
  input.defaultValue = String(initial); input.value = String(value);
  input.id = `mk-${prefix}-${++sequence}`; label.htmlFor = input.id;
  input.disabled = Boolean(options.disabled);
  if (options.name) input.name = options.name;
  const message = part('span', shell, 'message');
  message.textContent = options.error ?? '';
  if (options.error) {
    message.id = `${input.id}-error`; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', message.id);
  }
  const ends = part('div', shell, 'ends');
  ends.setAttribute('aria-hidden', 'true');
  part('span', ends, 'min').textContent = (options.formatValue ?? design.format)(min);
  part('span', ends, 'max').textContent = (options.formatValue ?? design.format)(max);
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-disabled', options.disabled ? '' : null);
  scope.attr(root, 'data-mk-error', options.error ? '' : null);
  scope.attr(root, 'data-mk-held', null);
  scope.attr(root, 'style', root.getAttribute('style'));
  const decorate = design.decorate?.({ root, track, thumb, scope, keep });
  const paint = (animate: boolean, before: number) => {
    const ratio = (value - min) / (max - min);
    const text = (options.formatValue ?? design.format)(value);
    input.value = String(value); input.setAttribute('aria-valuetext', text);
    root.style.setProperty(`--mk-${prefix}-ratio`, String(ratio));
    if (animate && !held && !reduced()) keep(rollDigits(output, text, value >= before ? 1 : -1, 0.3));
    else { const roll = rollDigits(output, text, value >= before ? 1 : -1, 0); roll?.progress(1).kill(); output.textContent = text; }
    decorate?.(ratio, value, animate && !held);
  };
  const emit = (type: 'input' | 'change') => {
    if (scope.disposed) return;
    const emitted = value;
    (type === 'input' ? options.onInput : options.onChange)?.(emitted);
    if (!scope.disposed) root.dispatchEvent(new CustomEvent(`mk:${type}`, { bubbles: true, detail: { value: emitted } }));
  };
  const set = (next: number, notify = false, animate = true) => {
    if (scope.disposed || !finite(next)) return;
    const before = value; value = snap(next); paint(animate, before);
    if (notify && value !== before) { emit('input'); committed = value; emit('change'); }
    // A controlled onInput render commonly writes this same value back before
    // the native change event. Keep its pending commit until release.
    else if (!notify && value !== before) committed = value;
  };
  scope.on(input, 'input', () => {
    if (input.disabled || input.matches(':disabled')) { input.value = String(value); return; }
    const before = value; value = snap(Number(input.value)); paint(true, before);
    if (value !== before) emit('input');
  });
  scope.on(input, 'change', () => {
    if (input.disabled || input.matches(':disabled')) return;
    const before = value; value = snap(Number(input.value));
    if (value !== before) paint(true, before);
    if (value !== committed) { committed = value; emit('change'); }
  });
  scope.on(input, 'pointerdown', () => {
    if (input.disabled || input.matches(':disabled')) return;
    held = true; root.setAttribute('data-mk-held', ''); keep(press(thumb));
  });
  const release = () => {
    if (!held) return;
    held = false; root.removeAttribute('data-mk-held');
    if (!reduced()) keep(gsap.fromTo(thumb, { scale: 1.12 }, { scale: 1, duration: 0.4, ease: EASE.swatch, overwrite: 'auto', clearProps: 'transform' }));
  };
  scope.on(window, 'pointerup', release); scope.on(window, 'pointercancel', release); scope.on(input, 'blur', release);
  if (input.form) scope.on(input.form, 'reset', (event) => scope.timeout(() => {
    if (!scope.disposed && !event.defaultPrevented) set(initial);
  }, 0));
  paint(false, value);
  return { get value() { return value; }, setValue: set, reset: (notify = false) => set(initial, notify), destroy: () => scope.dispose() };
}
