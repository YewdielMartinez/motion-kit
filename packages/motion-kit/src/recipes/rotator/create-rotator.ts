import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { wrap } from '../../core/math';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { clearStyles } from '../../core/styles';
import { inert, type Instance } from '../../core/types';

export interface RotatorOptions {
  interval?: number;
  autoplay?: boolean;
  index?: number;
  onChange?: (index: number) => void;
}
export interface RotatorInstance extends Instance {
  select(index: number): void;
  next(): void;
  previous(): void;
  readonly index: number;
}

export function createRotator(root: HTMLElement | null, options: RotatorOptions = {}): RotatorInstance {
  const items = root ? [...root.children] as HTMLElement[] : [];
  if (!root || !items.length) return inert({ select() {}, next() {}, previous() {}, index: 0 });
  registerMotion();
  const scope = createScope();
  const still = reduced();
  let index = 0;
  let hovered = false;
  let focused = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let animation: gsap.core.Tween | undefined;
  for (const item of items) scope.attr(item, 'style', item.getAttribute('style'));
  const select = (next: number, notify = true) => {
    if (scope.disposed || !Number.isFinite(next)) return;
    index = wrap(Math.round(next), items.length);
    animation?.kill();
    for (const [position, item] of items.entries()) {
      scope.attr(item, 'hidden', position === index ? null : '');
      scope.attr(item, 'inert', position === index ? null : '');
    }
    if (!still) animation = gsap.fromTo(items[index]!, { opacity: 0, y: TIMING.rotator.y }, { opacity: 1, y: 0, duration: TIMING.rotator.duration, overwrite: true });
    if (notify) {
      options.onChange?.(index);
      root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { index } }));
    }
  };
  const restart = () => {
    clearInterval(timer);
    if (scope.disposed || still || options.autoplay === false || hovered || focused || document.hidden || items.length < 2) return;
    timer = setInterval(() => select(index + 1), Math.max(100, options.interval ?? TIMING.rotator.interval));
  };
  const move = (next: number) => { select(next); restart(); };
  scope.on(root, 'pointerenter', () => { hovered = true; restart(); });
  scope.on(root, 'pointerleave', () => { hovered = false; restart(); });
  scope.on(root, 'focusin', () => { focused = true; restart(); });
  scope.on(root, 'focusout', (event) => {
    focused = root.contains(event.relatedTarget as Node | null);
    restart();
  });
  scope.on(document, 'visibilitychange', restart);
  scope.add(() => { clearInterval(timer); animation?.kill(); clearStyles(items, ['transform', 'translate', 'rotate', 'scale', 'opacity']); });
  select(options.index ?? 0, false);
  restart();
  return { select: move, next: () => move(index + 1), previous: () => move(index - 1), get index() { return index; }, destroy: () => scope.dispose() };
}
