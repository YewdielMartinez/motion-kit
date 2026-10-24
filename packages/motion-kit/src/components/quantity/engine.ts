import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface QuantityOptions {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  disabled?: boolean;
  onChange?: (value: number) => void;
}
export interface QuantityInstance extends Instance {
  setValue(value: number, notify?: boolean): void;
  readonly value: number;
}

/** Bounded numeric control. Bite/rotation is CSS; buttons remain native. */
export function createQuantity(root: HTMLElement | null, options: QuantityOptions = {}): QuantityInstance {
  const input = root?.querySelector<HTMLInputElement>('[data-mk-quantity-input]');
  if (!root || !input) return inert({ setValue() {}, value: 0 });
  const scope = createScope();
  const min = Number.isFinite(options.min) ? options.min! : 1;
  const max = Number.isFinite(options.max) ? Math.max(min, options.max!) : Math.max(min, 999);
  const step = Number.isFinite(options.step) && options.step! > 0 ? options.step! : 1;
  const steps = Math.floor((max - min) / step + 1e-9);
  const upper = Math.min(max, Number((min + steps * step).toFixed(10)));
  const normalize = (n: number) => Math.max(min, Math.min(upper, Number((min + Math.round((n - min) / step) * step).toFixed(10))));
  const original = input.value;
  const disabled = options.disabled ?? input.disabled;
  const decrease = root.querySelector<HTMLButtonElement>('[data-mk-quantity-decrease]');
  const increase = root.querySelector<HTMLButtonElement>('[data-mk-quantity-increase]');
  scope.attr(input, 'min', String(min));
  scope.attr(input, 'max', String(max));
  scope.attr(input, 'step', String(step));
  scope.attr(input, 'disabled', disabled ? '' : null);
  scope.attr(root, 'data-mk-ready', '');
  const initial = input.value.trim() ? Number(input.value) : NaN;
  let value = normalize(Number.isFinite(options.value) ? options.value! : Number.isFinite(initial) ? initial : min);
  let pendingReset: Event | null = null;
  const typed = () => (input.value.trim() && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : NaN);
  const render = (syncInput = true) => {
    if (pendingReset) {
      if (pendingReset.eventPhase !== 0) return;
      if (!pendingReset.defaultPrevented) value = normalize(Number.isFinite(typed()) ? typed() : min);
      pendingReset = null;
    }
    if (syncInput) input.value = String(value);
    if (decrease) scope.attr(decrease, 'disabled', disabled || value <= min ? '' : null);
    if (increase) scope.attr(increase, 'disabled', disabled || value >= upper ? '' : null);
  };
  const commit = (next: number, notify: boolean, syncInput: boolean) => {
    if (scope.disposed || !Number.isFinite(next)) return;
    if (pendingReset?.eventPhase === 0) pendingReset = null;
    const previous = value;
    value = normalize(next);
    render(syncInput);
    if (notify && value !== previous) {
      options.onChange?.(value);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value, previous } }));
    }
  };
  const setValue = (next: number, notify = true) => commit(next, notify, true);
  if (decrease) scope.on(decrease, 'click', () => { if (!decrease.disabled) setValue(value - step); });
  if (increase) scope.on(increase, 'click', () => { if (!increase.disabled) setValue(value + step); });
  // While typing, commit only numbers that are already valid and leave the text alone;
  // partial or out-of-range input settles on change/blur.
  scope.on(input, 'input', () => {
    const n = typed();
    if (Number.isFinite(n) && normalize(n) === n) commit(n, true, false);
  });
  scope.on(input, 'change', () => {
    if (Number.isFinite(typed())) setValue(typed());
    else render();
  });
  scope.on(input, 'blur', () => render());
  if (input.form) scope.on(input.form, 'reset', (event) => {
    // reset's native default action runs after its listeners. Match the final input silently.
    render();
    pendingReset = event;
    scope.timeout(() => { if (pendingReset === event) render(); }, 0);
  });
  scope.add(() => { input.value = original; });
  render();
  return { setValue, get value() { return value; }, destroy: () => scope.dispose() };
}
