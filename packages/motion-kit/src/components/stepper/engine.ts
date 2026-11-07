import { gsap, EASE, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { reduced } from '../../core/reduced';
import { inert, type Instance } from '../../core/types';
import { blurIn, press, rollDigits } from '../../motion/micro';

export interface StepperItem { label: string; description?: string; disabled?: boolean; completed?: boolean; error?: boolean }
export interface StepperOptions {
  items?: StepperItem[]; value?: number; defaultValue?: number; label?: string; name?: string;
  variant?: 'horizontal' | 'vertical' | 'compact' | 'dots';
  /** Only the next unfinished step can be entered with the navigation buttons. */
  linear?: boolean; disabled?: boolean;
  /**
   * Indicator only: the steps are plain text (no buttons, no hover, no focus
   * stops, no faded look). The value still moves with setValue/next/previous.
   */
  readOnly?: boolean;
  onChange?: (value: number) => void;
}
export interface StepperInstance extends Instance {
  readonly value: number;
  setValue(value: number, notify?: boolean): void;
  next(notify?: boolean): void; previous(notify?: boolean): void; reset(notify?: boolean): void;
}
export function createStepper(root: HTMLElement | null, options: StepperOptions = {}): StepperInstance {
  if (!root) return inert({ value: 0, setValue() {}, next() {}, previous() {}, reset() {} });
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (effect: gsap.core.Animation | null) => {
    for (const prior of effects) if (prior.totalProgress() === 1) effects.delete(prior);
    if (effect) effects.add(effect);
  };
  scope.add(() => { effects.forEach((effect) => effect.kill()); effects.clear(); });
  const items = (Array.isArray(options.items) ? options.items : []).filter((item) => item && typeof item.label === 'string');
  const clamp = (n: number) => Math.max(0, Math.min(Math.max(0, items.length - 1), Number.isFinite(n) ? Math.round(n) : 0));
  const initial = clamp(options.defaultValue ?? options.value ?? 0);
  let value = clamp(options.value ?? initial); let furthest = value;
  let pending: { value: number; furthest: number } | null = null;
  const nav = document.createElement('nav'); nav.dataset.mkStepperBody = ''; nav.setAttribute('aria-label', options.label ?? 'Progreso');
  const list = document.createElement('ol'); list.dataset.mkStepperList = ''; nav.append(list);
  const caption = document.createElement('span'); caption.dataset.mkStepperCaption = ''; caption.setAttribute('aria-live', 'polite'); nav.append(caption);
  root.append(nav); scope.add(() => nav.remove());
  const readOnly = Boolean(options.readOnly);
  const buttons: HTMLElement[] = []; const rows: HTMLLIElement[] = []; const marks: HTMLElement[] = []; const states: HTMLElement[] = [];
  items.forEach((item, index) => {
    const row = document.createElement('li'); row.dataset.mkStepperItem = '';
    const button = document.createElement(readOnly ? 'span' : 'button'); if (button instanceof HTMLButtonElement) button.type = 'button'; button.dataset.mkStepperStep = String(index);
    const marker = document.createElement('span'); marker.dataset.mkStepperMarker = ''; marker.setAttribute('aria-hidden', 'true');
    const copy = document.createElement('span'); copy.dataset.mkStepperCopy = '';
    const title = document.createElement('span'); title.dataset.mkStepperLabel = ''; title.textContent = item.label; copy.append(title);
    if (item.description) { const description = document.createElement('span'); description.dataset.mkStepperDescription = ''; description.textContent = item.description; copy.append(description); }
    // Read-only, the state is read out from the text (a span's aria-label is not).
    const state = document.createElement('span'); state.className = 'mk-sr-only'; if (readOnly) copy.append(state);
    button.append(marker, copy); row.append(button); list.append(row); buttons.push(button); rows.push(row); marks.push(marker); states.push(state);
    if (button instanceof HTMLButtonElement) scope.on(button, 'click', () => { if (!button.disabled && !button.matches(':disabled')) choose(index, true); });
  });
  const hidden = options.name ? document.createElement('input') : null;
  if (hidden) { hidden.type = 'hidden'; hidden.name = options.name!; hidden.disabled = Boolean(options.disabled); nav.append(hidden); }
  scope.attr(root, 'data-mk-ready', ''); scope.attr(root, 'data-mk-variant', options.variant ?? 'horizontal');
  scope.attr(root, 'data-mk-disabled', options.disabled ? '' : null);
  scope.attr(root, 'data-mk-read-only', readOnly ? '' : null);
  const paint = (animate: boolean, before: number) => {
    const nextEnabled = items.findIndex((item, index) => index > furthest && !item.disabled);
    const availableThrough = Math.max(furthest, nextEnabled);
    items.forEach((item, index) => {
      const selected = index === value; const complete = item.completed || index < value;
      rows[index]!.toggleAttribute('data-mk-current', selected);
      rows[index]!.toggleAttribute('data-mk-complete', Boolean(complete));
      rows[index]!.toggleAttribute('data-mk-error', Boolean(item.error));
      const button = buttons[index]!;
      const stateText = item.error ? ', requiere atención' : complete ? ', completado' : '';
      if (button instanceof HTMLButtonElement) {
        button.disabled = Boolean(options.disabled || item.disabled || options.linear && index > availableThrough);
        button.setAttribute('aria-label', `${index + 1}. ${item.label}${stateText}`);
      } else states[index]!.textContent = `${stateText}${selected ? ', paso actual' : ''}`;
      if (selected) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
      marks[index]!.textContent = item.error ? '!' : complete ? '✓' : String(index + 1);
    });
    if (hidden) hidden.value = String(value);
    const text = items.length ? `${value + 1} / ${items.length} · ${items[value]?.label ?? ''}` : 'No hay pasos';
    if (animate && !reduced()) keep(rollDigits(caption, text, value >= before ? 1 : -1, 0.3)); else caption.textContent = text;
  };
  const choose = (next: number, notify = false) => {
    if (scope.disposed) return;
    if (notify) pending = { value, furthest };
    const before = value; value = clamp(next); furthest = Math.max(furthest, value); paint(before !== value, before);
    if (before === value) return;
    if (!reduced() && buttons[value]) {
      if (!readOnly) keep(press(buttons[value]));
      keep(gsap.fromTo(marks[value]!, { scale: 0.7, filter: 'blur(4px)' }, { scale: 1, filter: 'blur(0px)', duration: 0.4, ease: EASE.pop, overwrite: 'auto', clearProps: 'transform,filter' }));
    }
    if (notify) { const emitted = value; options.onChange?.(emitted); if (!scope.disposed) root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value: emitted } })); }
  };
  const move = (direction: number, notify = true) => {
    if (options.disabled) return;
    for (let i = value + direction; i >= 0 && i < items.length; i += direction) if (!items[i]?.disabled) { choose(i, notify); break; }
  };
  const form = root.closest('form');
  if (form) scope.on(form, 'reset', (event) => scope.timeout(() => { if (!scope.disposed && !event.defaultPrevented) { furthest = initial; choose(initial); } }, 0));
  paint(false, value); keep(blurIn(rows, { from: 'soft', stagger: 0.04, duration: 0.35 }));
  return {
    get value() { return value; },
    setValue(next, notify = false) {
      const target = clamp(next);
      // A consumer can veto a notified navigation by restoring its prior value.
      // Roll the visit history back with it, before unlocking any later step.
      if (!notify && pending && target === pending.value) furthest = pending.furthest;
      pending = null;
      choose(target, notify);
    },
    next: (notify = true) => move(1, notify), previous: (notify = true) => move(-1, notify),
    reset: (notify = false) => { pending = null; furthest = initial; choose(initial, notify); }, destroy: () => scope.dispose(),
  };
}
