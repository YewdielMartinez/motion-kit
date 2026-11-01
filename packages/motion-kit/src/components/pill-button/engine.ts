import { registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * Pill button: a dark pill with a label and an arrow. When the pointer comes in
 * (or the keyboard focuses it) the dark fill gathers into a circle around the
 * icon on the swatch curve (.38,.49,0,1.5, a small overshoot), the label slides
 * left and turns to the text colour, and the arrow nudges forward; leaving, the
 * fill spreads back into the pill. `expand` turns it around: a circle by the
 * label that spreads into the pill. The motion is CSS (pill-button.css); the
 * engine builds the label, icon and fill when the markup lacks them, presses on
 * click, and shows the gathered state for a moment after a tap on touch.
 */

export interface PillButtonOptions {
  /** Start as the circle and spread into the pill on hover (default false). */
  expand?: boolean;
  /** The icon's markup when the button has no [data-mk-pill-icon] (default: an arrow). */
  icon?: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PillButtonInstance extends Instance {}

export const PILL_ARROW =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';

export function createPillButton(root: HTMLElement | null, options: PillButtonOptions = {}): PillButtonInstance {
  const control = root ? (root.matches('button, a, [role="button"]') ? root : root.querySelector<HTMLElement>('button, a, [role="button"]')) : null;
  if (!root || !control) return inert();
  registerMotion();
  const scope = createScope();

  // Only what the engine adds is taken back (React keeps its own nodes).
  const icon = control.querySelector<HTMLElement>('[data-mk-pill-icon]');
  if (!control.querySelector('[data-mk-pill-label]')) {
    const label = document.createElement('span');
    label.dataset.mkPillLabel = '';
    for (const node of [...control.childNodes]) if (node !== icon) label.append(node);
    control.prepend(label);
    scope.add(() => label.replaceWith(...label.childNodes));
  }
  if (!icon) {
    const made = document.createElement('span');
    made.dataset.mkPillIcon = '';
    made.setAttribute('aria-hidden', 'true');
    made.innerHTML = options.icon ?? PILL_ARROW;
    control.append(made);
    scope.add(() => made.remove());
  }
  const fill = document.createElement('span');
  fill.dataset.mkPillFill = '';
  fill.setAttribute('aria-hidden', 'true');
  control.prepend(fill);
  scope.add(() => fill.remove());

  scope.attr(control, 'data-mk-pill', options.expand ? 'expand' : '');
  scope.attr(root, 'data-mk-ready', '');

  // A tap has no hover: the gathered state shows for a moment.
  let tapped: ReturnType<typeof setTimeout> | undefined;
  scope.on(control, 'pointerdown', (event) => {
    press(control);
    if ((event as PointerEvent).pointerType !== 'touch') return;
    control.setAttribute('data-mk-active', '');
    clearTimeout(tapped);
    tapped = setTimeout(() => control.removeAttribute('data-mk-active'), 650);
  });
  scope.add(() => {
    clearTimeout(tapped);
    control.removeAttribute('data-mk-active');
  });

  return { destroy: () => scope.dispose() };
}
