import { gsap, EASE, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';
import { nextFrame } from '../core/frame';
import { clearStyles } from '../core/styles';

/*
 * Stepbro flowIn / flowOut: items drop in from 20 px above out of a 16 px blur,
 * 0.5 s, 50 ms apart (`flowSoft`), and leave 20 px down into the same blur.
 * Style 2 grows them from 90 % instead of moving them.
 */

export interface FlowInOptions {
  /** Distance travelled (style 1), px. */
  y?: number;
  blur?: number;
  duration?: number;
  stagger?: number;
  delay?: number;
  /** 1: drop from above (default). 2: grow from `startScale`. */
  style?: 1 | 2;
  startScale?: number;
  /** Last item first. */
  reverse?: boolean;
  /** With a single container as target, animate its matches instead. */
  target?: string;
  ease?: string;
  /**
   * Hide with visibility as well as opacity (default). Off for controls that must
   * take focus while they enter (menu options): a visibility:hidden element cannot.
   */
  autoAlpha?: boolean;
}

export interface FlowOutOptions {
  y?: number;
  blur?: number;
  duration?: number;
  stagger?: number;
  delay?: number;
  reverse?: boolean;
  target?: string;
}

const CLEAR = 'transform,filter,opacity,visibility';

function list(targets: gsap.TweenTarget, target?: string, reverse?: boolean): HTMLElement[] {
  let items: HTMLElement[];
  if (target && targets instanceof Element) items = [...targets.querySelectorAll<HTMLElement>(target)];
  else items = gsap.utils.toArray<HTMLElement>(targets);
  return reverse ? items.reverse() : items;
}

/** Flow items in. Returns the tween, or null when there is nothing to animate or motion is reduced. */
export function flowIn(targets: gsap.TweenTarget, options: FlowInOptions = {}): gsap.core.Tween | null {
  registerMotion();
  const {
    y = 20,
    blur = 16,
    duration = TIMING.flow,
    stagger = TIMING.flowStagger,
    delay = 0,
    style = 1,
    startScale = 0.9,
    reverse = false,
    target,
    ease = EASE.flow,
    autoAlpha = true,
  } = options;
  const items = list(targets, target, reverse);
  if (!items.length) return null;
  if (reduced()) {
    // Not gsap.set(clearProps): it would move hidden items around to measure them.
    clearStyles(items, ['transform', 'translate', 'rotate', 'scale', 'filter', 'opacity', 'visibility']);
    return null;
  }
  const from = style === 2 ? { scale: startScale } : { y: -y };
  const to = style === 2 ? { scale: 1 } : { y: 0 };
  const alpha = autoAlpha ? 'autoAlpha' : 'opacity';
  return gsap.fromTo(
    items,
    { ...from, [alpha]: 0, filter: `blur(${blur}px)` },
    { ...to, [alpha]: 1, filter: 'blur(0px)', duration, stagger, delay, ease, clearProps: CLEAR },
  );
}

/** Flow items out (down into a blur). They stay hidden afterwards; flowIn brings them back. */
export function flowOut(targets: gsap.TweenTarget, options: FlowOutOptions = {}): gsap.core.Tween | null {
  registerMotion();
  const { y = 20, blur = 16, duration = TIMING.flow, stagger = TIMING.flowStagger, delay = 0, reverse = false, target } = options;
  const items = list(targets, target, reverse);
  if (!items.length) return null;
  if (reduced()) {
    gsap.set(items, { autoAlpha: 0 });
    return null;
  }
  return gsap.to(items, { y, autoAlpha: 0, filter: `blur(${blur}px)`, duration, stagger, delay, ease: EASE.flow });
}

/**
 * Stepbro's step change: the current children flow out, `mutate` swaps the
 * content (render the next step there), and after a frame the new children flow in.
 */
export async function stepChange(
  container: HTMLElement,
  mutate: () => void | Promise<void>,
  { duration = TIMING.stepChange }: { duration?: number } = {},
): Promise<void> {
  const before = [...container.children] as HTMLElement[];
  const out = flowOut(before, { duration });
  if (out) await out;
  await mutate();
  await nextFrame();
  flowIn([...container.children] as HTMLElement[], { duration });
}
