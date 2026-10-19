import { gsap, registerMotion } from '../../core/gsap';
import { motionSpring } from '../../core/physics-spring';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { clearStyles } from '../../core/styles';
import { inert, type Instance } from '../../core/types';

export interface RepelBentoOptions { distance?: number; breakpoint?: number; }
export interface RepelBentoInstance extends Instance { play(): void; reset(): void; }

export function createRepelBento(root: HTMLElement | null, options: RepelBentoOptions = {}): RepelBentoInstance {
  if (!root || reduced()) return inert({ play() {}, reset() {} });
  registerMotion();
  const scope = createScope();
  const items = [...root.children] as HTMLElement[];
  const animations = new Map<HTMLElement, gsap.core.Tween>();
  const defaults = TIMING.repelBento;
  const enabled = () => innerWidth >= (options.breakpoint ?? defaults.breakpoint) && !matchMedia('(pointer: coarse)').matches;
  items.forEach((item) => scope.attr(item, 'style', item.getAttribute('style')));
  const animate = (item: HTMLElement, vars: gsap.TweenVars) => {
    animations.get(item)?.kill();
    animations.set(item, gsap.to(item, { ...vars, overwrite: true }));
  };
  const reset = () => {
    if (scope.disposed) return;
    items.forEach((item) => animate(item, { x: 0, y: 0, scale: 1, opacity: 1, ...motionSpring(...TIMING.springs.bentoRepel) }));
  };
  const play = () => {
    if (scope.disposed || !enabled()) return;
    items.forEach((item, index) => {
      const rect = item.getBoundingClientRect();
      gsap.set(item, { x: (rect.left + rect.width / 2 - innerWidth / 2) * defaults.offset, y: (rect.top + rect.height / 2 - innerHeight / 2) * defaults.offset, opacity: 0 });
      animate(item, { x: 0, y: 0, opacity: 1, delay: index * defaults.stagger, ...motionSpring(...TIMING.springs.bentoEnter) });
    });
  };
  items.forEach((hovered) => scope.on(hovered, 'pointerenter', () => {
    if (!enabled()) return;
    const origin = hovered.getBoundingClientRect();
    items.forEach((item) => {
      if (item === hovered) { animate(item, { x: 0, y: 0, scale: 1.02, opacity: 1, ...motionSpring(...TIMING.springs.bentoRepel) }); return; }
      const rect = item.getBoundingClientRect();
      const deltaX = rect.left + rect.width / 2 - origin.left - origin.width / 2;
      const deltaY = rect.top + rect.height / 2 - origin.top - origin.height / 2;
      const distance = Math.hypot(deltaX, deltaY);
      const magnitude = distance > 0 ? Math.min(defaults.strength / distance, options.distance ?? defaults.distance) : 0;
      animate(item, { x: distance ? deltaX / distance * magnitude : 0, y: distance ? deltaY / distance * magnitude : 0, scale: 1, opacity: 1, ...motionSpring(...TIMING.springs.bentoRepel) });
    });
  }));
  scope.on(root, 'pointerleave', reset);
  scope.on(window, 'resize', reset);
  scope.add(() => {
    animations.forEach((animation) => animation.kill());
    clearStyles(items, ['transform', 'translate', 'rotate', 'scale', 'opacity']);
  });
  if (typeof IntersectionObserver === 'function') {
    const observer = scope.observe(new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      play();
      observer.disconnect();
    }, { threshold: 0.15 }));
    observer.observe(root);
  } else play();
  return { play, reset, destroy: () => scope.dispose() };
}
