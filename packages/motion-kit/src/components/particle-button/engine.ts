import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { burst, press } from '../../motion/micro';

export interface ParticleButtonOptions {
  /** Used only when the control has no authored content. */
  label?: string;
  /** Number of particle pairs, clamped to 3–16. */
  count?: number;
  distance?: number;
  onAction?: () => void;
}
export interface ParticleButtonInstance extends Instance { burst(): void; }

export function createParticleButton(root: HTMLElement | null, options: ParticleButtonOptions = {}): ParticleButtonInstance {
  if (!root) return inert({ burst() {} });
  registerMotion();
  const scope = createScope();
  let button = root.matches('button') ? root as HTMLButtonElement : root.querySelector<HTMLButtonElement>('button');
  if (!button) { button = document.createElement('button'); root.append(button); const made = button; scope.add(() => made.remove()); }
  const control = button;
  if (!control.textContent?.trim() && !control.querySelector('[aria-label], svg, img')) {
    const name = document.createElement('span'); name.textContent = options.label ?? 'Celebrar'; control.append(name); scope.add(() => name.remove());
  }
  const originalStyle = control.getAttribute('style');
  const originalTransform = control.style.transform;
  scope.add(() => { if (originalStyle === null) control.removeAttribute('style'); else control.setAttribute('style', originalStyle); });
  scope.attr(control, 'type', control.getAttribute('type') ?? 'button');
  scope.attr(control, 'data-mk-particle-button', '');
  scope.attr(root, 'data-mk-ready', '');
  const count = Number.isFinite(options.count) ? Math.min(16, Math.max(3, Math.round(options.count!))) : 9;
  const distance = Number.isFinite(options.distance) ? Math.min(100, Math.max(12, options.distance!)) : 52;
  let particles: gsap.core.Animation | null = null;
  let pressing: gsap.core.Animation | null = null;
  const fire = () => {
    if (scope.disposed || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
    particles?.kill();
    particles = reduced() ? null : burst(control, { count, distance, ring: false, size: 5, colors: ['var(--mk-text)', 'var(--mk-accent)'] });
  };
  scope.on(control, 'click', (event) => {
    if (control.disabled || control.getAttribute('aria-disabled') === 'true') { event.preventDefault(); return; }
    pressing?.kill(); pressing = press(control);
    pressing?.eventCallback('onComplete', () => { gsap.set(control, { clearProps: 'transform,scale' }); control.style.transform = originalTransform; if (!control.getAttribute('style')) control.removeAttribute('style'); });
    fire();
    options.onAction?.();
    root.dispatchEvent(new CustomEvent('mk:action', { bubbles: true }));
  });
  scope.add(() => { particles?.kill(); pressing?.kill(); });
  return { burst: fire, destroy: () => scope.dispose() };
}
