import { gsap, Flip, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';

/*
 * Stepbro's layout reflow: items that changed place travel there on a spring
 * (0.62 s, ratio .52) and new ones grow in (scale .94, in 60 % of the time).
 * Capture before the DOM change, reflow after it; items pair by `data-flip-id`.
 * Don't make the items `position: absolute` — the list would collapse.
 */

export interface CapturedLayout {
  state: ReturnType<typeof Flip.getState>;
  ids: Set<string | undefined>;
}

export function captureLayout(root: Element, selector: string): CapturedLayout {
  registerMotion();
  const items = [...root.querySelectorAll<HTMLElement>(selector)];
  return { state: Flip.getState(items), ids: new Set(items.map((item) => item.dataset.flipId)) };
}

export function reflowLayout(root: Element, selector: string, captured: CapturedLayout, { duration = TIMING.layoutTravel }: { duration?: number } = {}) {
  registerMotion();
  if (reduced()) return null;
  const targets = [...root.querySelectorAll<HTMLElement>(selector)];
  return Flip.from(captured.state, {
    targets,
    duration,
    ease: EASE.layoutReflow,
    zIndex: 3,
    onEnter: (elements) =>
      gsap.fromTo(
        elements,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: duration * TIMING.layoutEnterFactor, ease: EASE.layoutReflow, clearProps: 'opacity,transform' },
      ),
  });
}
