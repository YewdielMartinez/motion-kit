import { gsap, registerMotion } from '../../core/gsap';
import { nextFrame } from '../../core/frame';
import { entrances, reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { clearStyles } from '../../core/styles';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';
import { revealCounter } from '../../motion/count';
import { flowIn, flowOut } from '../../motion/flow';
import { chatBackgroundOf } from '../chat-background/engine';

/*
 * Stepbro's onboarding: one step at a time. Changing step flows the current
 * step's items out (down into a 16 px blur, 0.5 s, 50 ms apart), swaps the step,
 * waits a frame and flows the next one's items in from above. A counter rolls
 * to the step number (0.9 s), focus moves to the new step's title, and while a
 * step works (busy) the chat background inside speeds up and grows (energy 1.6,
 * scale 1.8 in 0.8 s; back in 0.6 s).
 * Parts: [data-mk-step] (items: [data-mk-flow-item], else its children),
 * [data-mk-step-title], [data-mk-counter], [data-mk-step-next|prev|goto="n"].
 */

export interface StepsOptions {
  /** First step shown (0-based). Default: the one marked data-mk-current, else 0. */
  index?: number;
  duration?: number;
  /** Flow the first step in on start (default, as Stepbro). */
  animateFirst?: boolean;
  /** Items of a step that flow (default [data-mk-flow-item], else the step's children). */
  target?: string;
  onChange?: (index: number, previous: number) => void;
}

export interface StepsInstance extends Instance {
  next(): Promise<void>;
  prev(): Promise<void>;
  goTo(index: number): Promise<void>;
  /** A step is working: drives the chat background inside (Stepbro's onBusy). */
  busy(on: boolean): void;
  readonly index: number;
  readonly count: number;
  readonly steps: HTMLElement[];
}

export interface StepDetail {
  index: number;
  previous: number;
  step: HTMLElement;
}

const STEP = '[data-mk-step]';
const ITEM_STYLES = ['transform', 'translate', 'rotate', 'scale', 'filter', 'opacity', 'visibility'];

export function createSteps(root: HTMLElement | null, options: StepsOptions = {}): StepsInstance {
  // Steps of this root only, not those of a nested one.
  const steps = root
    ? [...root.querySelectorAll<HTMLElement>(STEP)].filter((step) => {
        const outer = step.parentElement?.closest(STEP);
        return !outer || !root.contains(outer);
      })
    : [];
  if (!root || !steps.length) {
    warnOnce('steps: needs [data-mk-step] children');
    return inert({ next: async () => {}, prev: async () => {}, goTo: async () => {}, busy() {}, index: -1, count: 0, steps: [] });
  }
  registerMotion();
  const scope = createScope();
  const { duration = TIMING.onboarding.step, animateFirst = true, target = '[data-mk-flow-item]' } = options;
  const clamp = (value: number) => Math.min(steps.length - 1, Math.max(0, Math.round(value)));
  const marked = steps.findIndex((step) => step.hasAttribute('data-mk-current'));
  let index = clamp(options.index ?? (marked >= 0 ? marked : 0));
  let wanted = index;
  let running: Promise<void> | null = null;
  let stopCounter = () => {};

  const itemsOf = (step: HTMLElement) => {
    const marked = [...step.querySelectorAll<HTMLElement>(target)];
    return marked.length ? marked : ([...step.children] as HTMLElement[]);
  };
  const show = (current: number) => {
    steps.forEach((step, i) => {
      scope.attr(step, 'hidden', i === current ? null : '');
      scope.attr(step, 'data-mk-current', i === current ? '' : null);
    });
  };
  const counter = () => {
    const el = root.querySelector<HTMLElement>('[data-mk-counter]');
    if (!el) return;
    stopCounter();
    stopCounter = revealCounter(el, index + 1, { duration: TIMING.onboarding.counter });
  };
  const focusTitle = (step: HTMLElement) => {
    const title = step.querySelector<HTMLElement>('[data-mk-step-title]') ?? step.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6');
    if (!title) return;
    if (!title.hasAttribute('tabindex') && title.tabIndex < 0) scope.attr(title, 'tabindex', '-1');
    title.focus({ preventScroll: true });
  };

  // One loop at a time; it follows `wanted` until it settles. `running` is cleared
  // in the same tick the loop ends, so a goTo right after starts a new one.
  const change = async () => {
    try {
      while (wanted !== index && !scope.disposed) {
        const previous = index;
        const next = wanted;
        const out = reduced() ? null : flowOut(itemsOf(steps[previous]!), { duration });
        if (out) await out;
        if (scope.disposed) return;
        index = next;
        show(index);
        const step = steps[index]!;
        await nextFrame();
        if (scope.disposed) return;
        // Opacity only: a visibility-hidden title could not take the focus.
        const items = itemsOf(step);
        clearStyles(items, ['visibility']);
        flowIn(items, { duration, autoAlpha: false });
        counter();
        focusTitle(step);
        root.dispatchEvent(new CustomEvent<StepDetail>('mk:step', { bubbles: true, detail: { index, previous, step } }));
        options.onChange?.(index, previous);
      }
    } finally {
      running = null;
    }
  };

  const goTo = (to: number) => {
    wanted = clamp(to);
    if (wanted === index && !running) return Promise.resolve();
    running ??= change();
    return running;
  };

  show(index);
  scope.add(() => {
    stopCounter();
    for (const step of steps) {
      const items = itemsOf(step);
      gsap.killTweensOf(items);
      clearStyles(items, ITEM_STYLES);
    }
  });
  scope.on(root, 'click', (event) => {
    const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-step-next], [data-mk-step-prev], [data-mk-step-goto]');
    if (!trigger || !root.contains(trigger)) return;
    if (trigger.hasAttribute('data-mk-step-next')) void goTo(wanted + 1);
    else if (trigger.hasAttribute('data-mk-step-prev')) void goTo(wanted - 1);
    else void goTo(Number(trigger.dataset.mkStepGoto) - 1);
  });
  const counterEl = root.querySelector<HTMLElement>('[data-mk-counter]');
  if (counterEl) {
    const text = counterEl.textContent;
    counterEl.textContent = String(index + 1);
    scope.add(() => {
      counterEl.textContent = text;
    });
  }
  if (animateFirst && entrances()) flowIn(itemsOf(steps[index]!), { duration });
  root.dataset.mkReady = '';

  return {
    next: () => goTo(wanted + 1),
    prev: () => goTo(wanted - 1),
    goTo,
    busy(on: boolean) {
      scope.attr(root, 'aria-busy', on ? 'true' : null);
      const background = root.querySelector('.mk-chat-background, mk-chat-background');
      chatBackgroundOf(background)?.busy(on);
    },
    get index() {
      return index;
    },
    get count() {
      return steps.length;
    },
    get steps() {
      return steps;
    },
    destroy() {
      scope.dispose();
      delete root.dataset.mkReady;
    },
  };
}
