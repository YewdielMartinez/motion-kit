import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press, rollDigits } from '../../motion/micro';

export interface BadgeButtonOptions {
  label?: string;
  count?: number;
  /** Increment requested by an activation; use 0 for a host-owned count. Default 1. */
  step?: number;
  /** Hide the badge when its count is zero (default true). */
  hideZero?: boolean;
  max?: number;
  onChange?: (count: number) => void;
}
export interface BadgeButtonInstance extends Instance {
  setCount(count: number, notify?: boolean): void;
  readonly count: number;
}
const normalize = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.round(value))) : 0;
let sequence = 0;
export function createBadgeButton(root: HTMLElement | null, options: BadgeButtonOptions = {}): BadgeButtonInstance {
  if (!root) return inert({ setCount() {}, count: 0 });
  registerMotion();
  const scope = createScope();
  let button = root.matches('button') ? root as HTMLButtonElement : root.querySelector<HTMLButtonElement>('button');
  if (!button) { button = document.createElement('button'); root.append(button); const made = button; scope.add(() => made.remove()); }
  const control = button;
  if (!control.textContent?.trim() && !control.querySelector('[aria-label], svg, img')) {
    const label = document.createElement('span'); label.textContent = options.label ?? 'Guardar'; control.append(label); scope.add(() => label.remove());
  }
  const originalStyle = control.getAttribute('style');
  const originalTransform = control.style.transform;
  scope.add(() => { if (originalStyle === null) control.removeAttribute('style'); else control.setAttribute('style', originalStyle); });
  const badge = document.createElement('span'); badge.dataset.mkBadgeCount = ''; badge.setAttribute('aria-hidden', 'true'); control.append(badge); scope.add(() => badge.remove());
  // Keep the actual quantity in the accessible name even when the visual badge reads "99+".
  const spoken = document.createElement('span'); spoken.className = 'mk-sr-only'; control.append(spoken); scope.add(() => spoken.remove());
  const authoredLabel = control.getAttribute('aria-label');
  const labelledBy = control.getAttribute('aria-labelledby');
  if (labelledBy?.trim()) {
    spoken.id = `mk-badge-quantity-${++sequence}`;
    scope.attr(control, 'aria-labelledby', `${labelledBy} ${spoken.id}`);
  }
  scope.attr(control, 'type', control.getAttribute('type') ?? 'button');
  scope.attr(control, 'data-mk-badge-button', '');
  scope.attr(root, 'data-mk-ready', '');
  let count = normalize(options.count ?? 0);
  const max = Math.max(1, normalize(options.max ?? 99));
  const step = Number.isFinite(options.step) ? Math.round(options.step!) : 1;
  let rolling: gsap.core.Animation | null = null;
  let bump: gsap.core.Animation | null = null;
  let pressing: gsap.core.Animation | null = null;
  const format = () => count > max ? `${max}+` : String(count);
  const announce = () => {
    spoken.textContent = ` (${count})`;
    if (!labelledBy?.trim() && authoredLabel?.trim()) scope.attr(control, 'aria-label', `${authoredLabel} (${count})`);
  };
  const paint = () => { badge.hidden = options.hideZero !== false && count === 0; badge.textContent = format(); announce(); };
  const setCount = (next: number, notify = false) => {
    if (scope.disposed || !Number.isFinite(next)) return;
    const previous = count;
    count = normalize(next);
    if (count === previous) return;
    const wasHidden = badge.hidden;
    badge.hidden = options.hideZero !== false && count === 0;
    announce();
    rolling?.kill(); bump?.kill();
    if (reduced() || badge.hidden) paint();
    else {
      rolling = rollDigits(badge, format(), count >= previous ? 1 : -1, .34);
      bump = gsap.fromTo(badge, { scale: wasHidden ? .35 : .8, y: wasHidden ? 7 : 0 }, { scale: 1, y: 0, duration: .5, ease: wasHidden ? EASE.pop : EASE.swatch });
    }
    if (notify) { options.onChange?.(count); root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { count } })); }
  };
  scope.on(control, 'click', (event) => {
    if (control.disabled || control.getAttribute('aria-disabled') === 'true') { event.preventDefault(); return; }
    pressing?.kill(); pressing = press(control);
    pressing?.eventCallback('onComplete', () => { gsap.set(control, { clearProps: 'transform,scale' }); control.style.transform = originalTransform; if (!control.getAttribute('style')) control.removeAttribute('style'); });
    setCount(count + step, true);
  });
  paint();
  scope.add(() => { rolling?.kill(); bump?.kill(); pressing?.kill(); gsap.killTweensOf(badge); });
  return { setCount, get count() { return count; }, destroy: () => scope.dispose() };
}
