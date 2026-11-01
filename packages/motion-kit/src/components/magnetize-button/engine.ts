import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

export interface MagnetizeButtonOptions {
  label?: string;
  /** Discrete particles, clamped to 4–24. No idle ticker. */
  count?: number;
  /** Distance outside the button where the particles rest, default 42px. */
  reach?: number;
  onAction?: () => void;
}
export interface MagnetizeButtonInstance extends Instance { attract(): void; release(): void; readonly attracted: boolean; }

export function createMagnetizeButton(root: HTMLElement | null, options: MagnetizeButtonOptions = {}): MagnetizeButtonInstance {
  if (!root) return inert({ attract() {}, release() {}, attracted: false });
  registerMotion();
  const scope = createScope();
  let button = root.matches('button') ? root as HTMLButtonElement : root.querySelector<HTMLButtonElement>('button');
  if (!button) { button = document.createElement('button'); root.append(button); const made = button; scope.add(() => made.remove()); }
  const control = button;
  if (!control.textContent?.trim() && !control.querySelector('[aria-label], svg, img')) {
    const label = document.createElement('span'); label.textContent = options.label ?? 'Reunir ideas'; control.append(label); scope.add(() => label.remove());
  }
  const originalStyle = control.getAttribute('style');
  const originalTransform = control.style.transform;
  scope.add(() => { if (originalStyle === null) control.removeAttribute('style'); else control.setAttribute('style', originalStyle); });
  scope.attr(control, 'type', control.getAttribute('type') ?? 'button');
  scope.attr(control, 'data-mk-magnetize-button', '');
  scope.attr(root, 'data-mk-ready', '');
  const layer = document.createElement('span'); layer.dataset.mkMagnetParticles = ''; layer.setAttribute('aria-hidden', 'true'); control.append(layer); scope.add(() => layer.remove());
  const count = Number.isFinite(options.count) ? Math.min(24, Math.max(4, Math.round(options.count!))) : 14;
  const reach = Number.isFinite(options.reach) ? Math.min(90, Math.max(16, options.reach!)) : 42;
  const dots: HTMLElement[] = [];
  for (let i = 0; i < count; i++) { const dot = document.createElement('i'); layer.append(dot); dots.push(dot); }
  let hovered = false;
  let focused = false;
  let attracted = false;
  let tween: gsap.core.Timeline | null = null;
  let pressing: gsap.core.Animation | null = null;
  const disabled = () => control.disabled || control.getAttribute('aria-disabled') === 'true';
  const positions = (near: boolean) => {
    const w = control.offsetWidth || 160;
    const h = control.offsetHeight || 48;
    return dots.map((_, i) => {
      const angle = i / count * Math.PI * 2 - Math.PI / 2;
      // Intersect a ray with the rounded rectangle envelope; attraction lands at the perimeter.
      const c = Math.cos(angle); const s = Math.sin(angle);
      const boundary = Math.min((w / 2 + 4) / Math.max(.001, Math.abs(c)), (h / 2 + 4) / Math.max(.001, Math.abs(s)));
      const radius = boundary + (near ? 0 : reach * (.72 + (i % 3) * .14));
      return { x: c * radius, y: s * radius, opacity: near ? .88 : .25, scale: near ? 1 : .6 };
    });
  };
  const paint = (near: boolean, animate: boolean) => {
    tween?.kill(); tween = null;
    layer.hidden = reduced() || disabled();
    if (layer.hidden) { attracted = false; scope.attr(control, 'data-mk-attracted', null); return; }
    attracted = near;
    scope.attr(control, 'data-mk-attracted', near ? '' : null);
    const targets = positions(near);
    if (!animate) { dots.forEach((dot, i) => gsap.set(dot, targets[i]!)); return; }
    tween = gsap.timeline();
    dots.forEach((dot, i) => tween!.to(dot, { ...targets[i]!, duration: near ? .62 : .48, ease: near ? EASE.swatch : EASE.signature }, i * .008));
  };
  const sync = () => paint(hovered || focused, true);
  scope.on(control, 'pointerenter', () => { hovered = true; sync(); });
  scope.on(control, 'pointerleave', () => { hovered = false; sync(); });
  scope.on(control, 'focus', () => { focused = true; sync(); });
  scope.on(control, 'blur', () => { focused = false; sync(); });
  scope.on(control, 'click', (event) => {
    if (disabled()) { event.preventDefault(); return; }
    pressing?.kill(); pressing = press(control);
    pressing?.eventCallback('onComplete', () => { gsap.set(control, { clearProps: 'transform,scale' }); control.style.transform = originalTransform; if (!control.getAttribute('style')) control.removeAttribute('style'); });
    options.onAction?.(); root.dispatchEvent(new CustomEvent('mk:action', { bubbles: true }));
  });
  if (typeof ResizeObserver !== 'undefined') scope.observe(new ResizeObserver(() => paint(attracted, false))).observe(control);
  if (typeof MutationObserver !== 'undefined') scope.observe(new MutationObserver(() => paint(hovered || focused, false))).observe(control, { attributes: true, attributeFilter: ['disabled', 'aria-disabled'] });
  if (typeof matchMedia === 'function') { const media = matchMedia('(prefers-reduced-motion: reduce)'); scope.on(media, 'change', () => paint(hovered || focused, false)); }
  paint(false, false);
  scope.add(() => { tween?.kill(); pressing?.kill(); gsap.killTweensOf(dots); });
  return { attract: () => { if (!scope.disposed) paint(true, true); }, release: () => { if (!scope.disposed) paint(false, true); }, get attracted() { return attracted; }, destroy: () => scope.dispose() };
}
