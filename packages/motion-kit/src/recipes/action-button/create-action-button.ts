import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

export type ActionButtonVariant = 'primary' | 'secondary' | 'icon' | 'stepper' | 'film';
export interface ActionButtonOptions {
  variant?: ActionButtonVariant;
  /** Toggle aria-pressed on activation. Ordinary action buttons leave it unset. */
  toggle?: boolean;
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}
export interface ActionButtonInstance extends Instance {
  setPressed(pressed: boolean): void;
  readonly pressed: boolean;
}

/** Drawn press buttons and a masked rolling-label film variant. Uses native activation. */
export function createActionButton(root: HTMLElement | null, options: ActionButtonOptions = {}): ActionButtonInstance {
  if (!root) return inert({ setPressed() {}, pressed: false });
  const scope = createScope();
  const variant = options.variant ?? (root.getAttribute('data-mk-action-variant') as ActionButtonVariant | null) ?? 'primary';
  scope.attr(root, 'data-mk-action-variant', variant);
  scope.attr(root, 'data-mk-action-ready', '');
  const label = root.querySelector<HTMLElement>('[data-mk-action-label]');
  if (label && variant === 'film') {
    const nodes = [...label.childNodes];
    const line = document.createElement('span');
    line.className = 'mk-action-button__line';
    line.append(...nodes);
    const copy = document.createElement('span');
    copy.className = 'mk-action-button__copy';
    copy.setAttribute('aria-hidden', 'true');
    // Plain text prevents duplicate interactive controls or IDs inside the label.
    copy.textContent = line.textContent;
    label.append(line, copy);
    scope.add(() => { label.replaceChildren(...nodes); });
  }
  let pressed = options.pressed ?? root.getAttribute('aria-pressed') === 'true';
  if (options.toggle || options.pressed !== undefined) scope.attr(root, 'aria-pressed', String(pressed));
  const setPressed = (next: boolean) => {
    if (scope.disposed || next === pressed) return;
    pressed = next;
    scope.attr(root, 'aria-pressed', String(pressed));
    options.onPressedChange?.(pressed);
    root.dispatchEvent(new CustomEvent('mk:action-change', { bubbles: true, detail: { pressed } }));
  };
  scope.on(root, 'click', (event) => {
    if (event.defaultPrevented) return;
    if (root.hasAttribute('disabled') || root.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    if (options.toggle) setPressed(!pressed);
  });
  return { setPressed, get pressed() { return pressed; }, destroy: () => scope.dispose() };
}
