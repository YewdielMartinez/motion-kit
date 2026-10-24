import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export interface InputOtpOptions {
  length?: number;
  value?: string;
  mask?: boolean;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}
export interface InputOtpInstance extends Instance {
  setValue(value: string, notify?: boolean): void;
  focus(): void;
  readonly value: string;
}

/** One real input preserves native editing, mobile autofill and password managers. */
export function createInputOtp(root: HTMLElement | null, options: InputOtpOptions = {}): InputOtpInstance {
  const input = root?.querySelector<HTMLInputElement>('[data-mk-otp-input]');
  const slots = root?.querySelector<HTMLElement>('[data-mk-otp-slots]');
  if (!root || !input || !slots) return inert({ setValue() {}, focus() {}, value: '' });
  const scope = createScope();
  const length = Number.isFinite(options.length) ? Math.min(16, Math.max(1, Math.round(options.length!))) : 6;
  const clean = (text: string) => text.replace(/[^0-9]/g, '').slice(0, length);
  const original = input.value;
  const originalNodes = [...slots.childNodes];
  let value = clean(options.value ?? input.value);
  let pendingReset: Event | null = null;
  const cells = Array.from({ length }, () => {
    const cell = document.createElement('span');
    cell.className = 'mk-input-otp__slot';
    return cell;
  });
  slots.replaceChildren(...cells);
  scope.attr(slots, 'aria-hidden', 'true');
  scope.attr(input, 'type', 'text');
  scope.attr(input, 'inputmode', 'numeric');
  scope.attr(input, 'autocomplete', 'one-time-code');
  scope.attr(input, 'maxlength', String(length));
  scope.attr(input, 'pattern', `[0-9]{${length}}`);
  scope.attr(root, 'data-mk-ready', '');
  const render = () => {
    if (pendingReset) {
      if (pendingReset.eventPhase !== 0) return;
      if (!pendingReset.defaultPrevented) value = clean(input.value);
      pendingReset = null;
    }
    input.value = value;
    const active = document.activeElement === input ? Math.min(length - 1, input.selectionStart ?? value.length) : -1;
    cells.forEach((cell, i) => {
      const text = value[i] ? options.mask ? '•' : value[i]! : '';
      if (cell.textContent !== text) cell.textContent = text;
      cell.toggleAttribute('data-mk-active', i === active);
      cell.toggleAttribute('data-mk-filled', i < value.length);
    });
    scope.attr(root, 'data-mk-complete', value.length === length ? '' : null);
  };
  const setValue = (next: string, notify = true) => {
    if (scope.disposed) return;
    if (pendingReset?.eventPhase === 0) pendingReset = null;
    const previous = value;
    value = clean(String(next));
    render();
    if (notify && value !== previous) {
      options.onChange?.(value);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value, complete: value.length === length } }));
      if (value.length === length) {
        options.onComplete?.(value);
        root.dispatchEvent(new CustomEvent('mk:complete', { bubbles: true, detail: { value } }));
      }
    }
  };
  scope.on(input, 'input', (event) => {
    if ((event as InputEvent).isComposing) return;
    const caret = clean(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
    setValue(input.value);
    input.setSelectionRange(caret, caret);
    render();
  });
  scope.on(input, 'compositionend', () => setValue(input.value));
  scope.on(input, 'paste', (event) => {
    const text = (event as ClipboardEvent).clipboardData?.getData('text');
    if (text === undefined) return;
    event.preventDefault();
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    const inserted = clean(text);
    setValue(value.slice(0, start) + inserted + value.slice(end));
    const caret = Math.min(length, start + inserted.length);
    input.setSelectionRange(caret, caret);
    render();
  });
  scope.on(input, 'focus', render);
  scope.on(input, 'blur', render);
  scope.on(input, 'keyup', render);
  scope.on(input, 'click', render);
  scope.on(document, 'selectionchange', () => { if (document.activeElement === input) render(); });
  if (input.form) scope.on(input.form, 'reset', (event) => {
    render();
    pendingReset = event;
    scope.timeout(() => { if (pendingReset === event) render(); }, 0);
  });
  scope.add(() => { slots.replaceChildren(...originalNodes); input.value = original; });
  render();
  return { setValue, focus: () => { if (!scope.disposed) input.focus(); }, get value() { return value; }, destroy: () => scope.dispose() };
}
