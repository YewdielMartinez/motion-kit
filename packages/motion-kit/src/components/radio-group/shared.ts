import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn, press, rollDigits } from '../../motion/micro';

export interface ChoiceItem { value: string; label: string; description?: string; disabled?: boolean; symbol?: string }
export interface ChoiceOptions {
  items?: ChoiceItem[]; value?: string | null; defaultValue?: string | null; name?: string; label?: string;
  disabled?: boolean; required?: boolean; error?: string; variant?: string;
  caption?: (value: string | null) => string;
  eventValue?: (value: string | null) => unknown;
  onChange?: (value: string | null) => void;
  /** Play the blur-in entrance of the options (default true). Wrappers pass false when they rebuild for new content. */
  entrance?: boolean;
  /** Private: decorates the options after each paint; `animate` is true only for live changes. */
  decorate?: (labels: HTMLLabelElement[], index: number, previous: number, animate: boolean, keep: (effect: gsap.core.Animation | null) => void) => void;
}
export interface ChoiceInstance extends Instance { readonly value: string | null; setValue(value: string | null, notify?: boolean): void; reset(notify?: boolean): void }
let sequence = 0;

/** Private native-radio renderer. The browser owns arrow keys, validation and submission. */
export function createChoices(root: HTMLElement | null, prefix: string, options: ChoiceOptions): ChoiceInstance {
  if (!root) return inert({ value: null, setValue() {}, reset() {} });
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (effect: gsap.core.Animation | null) => {
    for (const prior of effects) if (prior.totalProgress() === 1) effects.delete(prior);
    if (effect) effects.add(effect);
  };
  scope.add(() => { effects.forEach((effect) => effect.kill()); effects.clear(); });
  const part = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element, name: string) => {
    const el = document.createElement(tag);
    el.setAttribute(`data-mk-${prefix}-${name}`, '');
    parent.append(el);
    return el;
  };
  const shell = part('div', root, 'body');
  scope.add(() => shell.remove());
  const group = part('div', shell, 'options');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', options.label ?? 'Elige una opción');
  group.setAttribute('aria-required', String(Boolean(options.required)));
  if (options.disabled) group.setAttribute('aria-disabled', 'true');
  const message = part('span', shell, 'message');
  message.id = `mk-${prefix}-message-${++sequence}`;
  message.setAttribute('aria-live', 'polite');
  group.setAttribute('aria-describedby', message.id);
  if (options.error) group.setAttribute('aria-invalid', 'true');
  const seen = new Set<string>();
  const items = (Array.isArray(options.items) ? options.items : []).filter((item) => {
    if (!item || typeof item.value !== 'string' || seen.has(item.value)) return false;
    seen.add(item.value); return true;
  });
  const name = options.name ?? `mk-${prefix}-${sequence}`;
  const valid = (candidate: string | null | undefined) => candidate != null && items.some((item) => item.value === candidate) ? candidate : null;
  const initial = valid(options.defaultValue !== undefined ? options.defaultValue : options.value);
  let value = valid(options.value !== undefined ? options.value : initial);
  const labels: HTMLLabelElement[] = [];
  const inputs: HTMLInputElement[] = [];
  for (const item of items) {
    const label = part('label', group, 'option');
    const input = part('input', label, 'input');
    input.type = 'radio'; input.name = name; input.value = item.value;
    input.required = Boolean(options.required);
    input.disabled = Boolean(options.disabled || item.disabled);
    input.defaultChecked = item.value === initial;
    const mark = part('span', label, 'mark');
    mark.setAttribute('aria-hidden', 'true'); mark.textContent = item.symbol ?? '';
    const copy = part('span', label, 'copy');
    part('span', copy, 'label').textContent = item.label;
    if (item.description) part('span', copy, 'description').textContent = item.description;
    if (options.error) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', message.id); }
    labels.push(label); inputs.push(input);
  }
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-variant', options.variant ?? 'pill');
  scope.attr(root, 'data-mk-disabled', options.disabled ? '' : null);
  scope.attr(root, 'data-mk-error', options.error ? '' : null);
  const paint = (animate: boolean, before: string | null) => {
    inputs.forEach((input, index) => {
      input.checked = input.value === value;
      labels[index]!.toggleAttribute('data-mk-selected', input.checked);
    });
    const caption = options.error ?? (items.length ? options.caption?.(value) ?? '' : 'No hay opciones');
    if (animate && !reduced()) keep(rollDigits(message, caption, Number(value) >= Number(before) ? 1 : -1, 0.28));
    else message.textContent = caption;
    const at = (candidate: string | null) => items.findIndex((item) => item.value === candidate);
    options.decorate?.(labels, at(value), at(before), animate && before !== value && !reduced(), keep);
  };
  const choose = (next: string | null, notify = false, animate = true) => {
    if (scope.disposed) return;
    const target = valid(next); const before = value;
    value = target; paint(animate, before);
    if (before === value) return;
    const index = items.findIndex((item) => item.value === value);
    if (animate && index >= 0 && !reduced()) {
      keep(press(labels[index]));
      keep(gsap.fromTo(labels[index]!.querySelector(`[data-mk-${prefix}-mark]`), { scale: 0.65, filter: 'blur(4px)' }, { scale: 1, filter: 'blur(0px)', duration: 0.4, ease: EASE.swatch, overwrite: 'auto', clearProps: 'transform,filter' }));
    }
    if (notify) {
      const emitted = value;
      options.onChange?.(emitted);
      if (!scope.disposed) root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value: options.eventValue ? options.eventValue(emitted) : emitted } }));
    }
  };
  inputs.forEach((input) => scope.on(input, 'change', () => {
    if (!input.disabled && !input.matches(':disabled') && input.checked) choose(input.value, true);
    else paint(false, value);
  }));
  const form = inputs[0]?.form;
  if (form) scope.on(form, 'reset', (event) => {
    // Reset is cancelable. Run after the browser restores checked/defaultChecked.
    scope.timeout(() => { if (!scope.disposed && !event.defaultPrevented) choose(initial, false); }, 0);
  });
  paint(false, value);
  if (options.entrance !== false) keep(blurIn(labels,{ from: 'soft', stagger: 0.035, duration: 0.35 }));
  return { get value() { return value; }, setValue: choose, reset: (notify = false) => choose(initial, notify), destroy: () => scope.dispose() };
}
