import { gsap, EASE, registerMotion } from '../../core/gsap';
import { requestFrame } from '../../core/frame';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { originOf, place, type Placement } from '../../core/position';

/*
 * Tooltip: a short description beside its trigger, shown when the pointer
 * rests on it (400 ms), when keyboard focus reaches it (at once) or on a long
 * press (500 ms, touch). It takes the preferred side, flips when that side has
 * no room, stays inside the viewport and points an arrow at the trigger's
 * centre; it lives in the top layer (popover API) so no overflow clips it.
 * Motion (Melon Mind): it pops from the arrow (scale .85, 4 px toward the
 * trigger, blur 4 → 0, .22 s, pop curve) and fades out in .12 s; moving to
 * another tooltip within .4 s shows it at once with a plain fade (warm), and
 * new text cross-fades. Escape hides it (WCAG 1.4.13); with `interactive` the
 * pointer can move onto it. The trigger is described by it (aria-describedby).
 */

export interface TooltipOptions {
  /** Text of the bubble (default: the trigger's title, which is removed so the browser's own does not show). */
  content?: string;
  /** Preferred side (default 'top'); 'auto' takes the roomiest. */
  placement?: Placement;
  /** Hover delay in ms (default 400). Focus shows it at once. */
  openDelay?: number;
  /** Delay before hiding when the pointer leaves, in ms (default 100). */
  closeDelay?: number;
  /** The pointer can move onto the bubble (links, selectable text). */
  interactive?: boolean;
  /** Arrow pointing at the trigger (default true). */
  arrow?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface TooltipInstance extends Instance {
  open(): void;
  close(): void;
  /** New text; an open tooltip cross-fades to it. Empty text hides it. */
  setContent(text: string): void;
  readonly isOpen: boolean;
}

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
/** A tooltip shown within this long after another one hid skips the delay and the pop. */
const WARM = 400;
let sequence = 0;
let current: { hide(instant: boolean): void } | null = null;
let lastHidden = -Infinity;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function createTooltip(root: HTMLElement | null, options: TooltipOptions = {}): TooltipInstance {
  if (!root) return inert({ open() {}, close() {}, setContent() {}, isOpen: false });
  registerMotion();
  const scope = createScope();
  const trigger = root.querySelector<HTMLElement>('[data-mk-tooltip-trigger]') ?? (root.matches(FOCUSABLE) ? root : root.querySelector<HTMLElement>(FOCUSABLE)) ?? root;
  const title = trigger.getAttribute('title');
  if (title !== null) scope.attr(trigger, 'title', null);
  let text = options.content ?? title ?? '';
  // Keyboard users must be able to reach what the tooltip describes.
  if (!trigger.matches(FOCUSABLE)) scope.attr(trigger, 'tabindex', '0');
  const openDelay = Number.isFinite(options.openDelay) ? Math.max(0, options.openDelay!) : 400;
  const closeDelay = Number.isFinite(options.closeDelay) ? Math.max(0, options.closeDelay!) : 100;
  const placement = options.placement ?? 'top';
  const withArrow = options.arrow !== false;

  const bubble = document.createElement('div');
  bubble.dataset.mkTooltipBubble = '';
  bubble.setAttribute('role', 'tooltip');
  bubble.id = `mk-tooltip-${++sequence}`;
  if (options.interactive) bubble.dataset.mkInteractive = '';
  const label = document.createElement('span');
  label.dataset.mkTooltipText = '';
  label.textContent = text;
  bubble.append(label);
  if (withArrow) {
    const arrow = document.createElement('span');
    arrow.dataset.mkTooltipArrow = '';
    arrow.setAttribute('aria-hidden', 'true');
    bubble.append(arrow);
  }
  // The top layer (popover API) escapes every overflow; without it the bubble hangs from <body>.
  const topLayer = typeof bubble.showPopover === 'function';
  if (topLayer) {
    bubble.setAttribute('popover', 'manual');
    root.append(bubble);
  } else {
    bubble.hidden = true;
    document.body.append(bubble);
  }
  scope.add(() => bubble.remove());
  scope.attr(trigger, 'aria-describedby', [trigger.getAttribute('aria-describedby'), bubble.id].filter(Boolean).join(' '));
  scope.attr(root, 'data-mk-open', null);
  scope.attr(root, 'data-mk-ready', '');

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  let motion: gsap.core.Animation | null = null;
  scope.add(() => {
    motion?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  let isOpen = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const later = (fn: () => void, ms: number) => {
    cancel();
    timer = setTimeout(fn, ms);
  };
  scope.add(cancel);

  const shown = () => (topLayer ? bubble.matches(':popover-open') : !bubble.hidden);
  const reveal = () => {
    if (shown()) return;
    if (topLayer) bubble.showPopover();
    else bubble.hidden = false;
  };
  const conceal = () => {
    if (!shown()) return;
    if (topLayer) bubble.hidePopover();
    else bubble.hidden = true;
  };

  const position = () => {
    const anchor = trigger.getBoundingClientRect();
    const box = bubble.getBoundingClientRect();
    const placed = place(anchor, { width: box.width, height: box.height }, { placement, gap: withArrow ? 10 : 6 });
    bubble.style.left = `${placed.x}px`;
    bubble.style.top = `${placed.y}px`;
    bubble.dataset.mkSide = placed.side;
    bubble.style.setProperty('--mk-tooltip-arrow', `${placed.arrow}px`);
    return placed;
  };
  let pending: (() => void) | null = null;
  const follow = () => {
    if (!isOpen || pending) return;
    pending = requestFrame(() => {
      pending = null;
      if (isOpen) position();
    });
  };
  scope.add(() => pending?.());

  const announce = (open: boolean) => {
    if (open) root.setAttribute('data-mk-open', '');
    else root.removeAttribute('data-mk-open');
    options.onOpenChange?.(open);
    root.dispatchEvent(new CustomEvent('mk:open-change', { bubbles: true, detail: { open } }));
  };

  const controller = {
    hide: (instant: boolean) => hide(instant),
  };

  const show = () => {
    cancel();
    if (isOpen || scope.disposed || !text) return;
    const warm = current !== null || now() - lastHidden < WARM;
    if (current && current !== controller) current.hide(true);
    current = controller;
    isOpen = true;
    motion?.kill();
    reveal();
    const placed = position();
    if (!reduced()) {
      if (warm) motion = gsap.fromTo(bubble, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'power1.out', clearProps: 'opacity' });
      else {
        const toward = 4;
        const offset = placed.side === 'top' ? { x: 0, y: toward } : placed.side === 'bottom' ? { x: 0, y: -toward } : placed.side === 'left' ? { x: toward, y: 0 } : { x: -toward, y: 0 };
        gsap.set(bubble, { transformOrigin: originOf(placed) });
        motion = gsap.fromTo(
          bubble,
          { opacity: 0, scale: 0.85, filter: 'blur(4px)', ...offset },
          { opacity: 1, scale: 1, filter: 'blur(0px)', x: 0, y: 0, duration: 0.22, ease: EASE.pop, clearProps: 'opacity,scale,filter,transform,transformOrigin' },
        );
      }
    }
    announce(true);
  };

  const hide = (instant = false) => {
    cancel();
    if (!isOpen) return;
    isOpen = false;
    if (current === controller) current = null;
    lastHidden = now();
    motion?.kill();
    const finish = () => {
      conceal();
      gsap.set(bubble, { clearProps: 'opacity,scale,filter,transform,transformOrigin' });
    };
    if (instant || reduced()) finish();
    else motion = gsap.to(bubble, { opacity: 0, scale: 0.96, duration: 0.12, ease: 'power2.in', onComplete: finish });
    announce(false);
  };
  scope.add(() => {
    if (current === controller) current = null;
  });

  /** The last input: focus after a click is not keyboard focus. */
  let pointerInput = false;
  scope.on(document, 'pointerdown', () => (pointerInput = true), true);
  scope.on(document, 'keydown', () => (pointerInput = false), true);

  scope.on(trigger, 'pointerenter', (event) => {
    if ((event as PointerEvent).pointerType === 'touch') return;
    later(show, current || now() - lastHidden < WARM ? 0 : openDelay);
  });
  scope.on(trigger, 'pointerleave', (event) => {
    if ((event as PointerEvent).pointerType === 'touch') return;
    later(() => hide(), closeDelay);
  });
  // Touch: a long press shows it for a moment.
  scope.on(trigger, 'pointerdown', (event) => {
    if ((event as PointerEvent).pointerType === 'touch') later(show, 500);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    scope.on(trigger, type, (event) => {
      if ((event as PointerEvent).pointerType !== 'touch') return;
      if (isOpen) later(() => hide(), 1500);
      else cancel();
    });
  }
  if (options.interactive) {
    scope.on(bubble, 'pointerenter', cancel);
    scope.on(bubble, 'pointerleave', () => later(() => hide(), closeDelay));
  }
  scope.on(trigger, 'focusin', () => {
    if (!pointerInput) show();
  });
  scope.on(trigger, 'focusout', (event) => {
    if (options.interactive && bubble.contains((event as FocusEvent).relatedTarget as Node | null)) return;
    hide();
  });
  scope.on(document, 'keydown', (event) => {
    if ((event as KeyboardEvent).key === 'Escape' && isOpen) hide();
  });
  scope.on(window, 'resize', follow);
  scope.on(window, 'scroll', follow, { capture: true, passive: true });
  scope.add(() => {
    if (isOpen) conceal();
  });

  return {
    open: show,
    close: () => hide(),
    setContent(next) {
      if (scope.disposed) return;
      text = next;
      if (!text) {
        label.textContent = '';
        hide();
        return;
      }
      if (!isOpen || reduced() || label.textContent === text) {
        label.textContent = text;
        if (isOpen) position();
        return;
      }
      gsap.killTweensOf(label);
      keep(
        gsap
          .timeline()
          .to(label, { opacity: 0, filter: 'blur(3px)', duration: 0.1, ease: 'power1.in' })
          .call(() => {
            label.textContent = text;
            if (isOpen) position();
          })
          .to(label, { opacity: 1, filter: 'blur(0px)', duration: 0.16, ease: 'power1.out', clearProps: 'opacity,filter' }),
      );
    },
    get isOpen() {
      return isOpen;
    },
    destroy: () => scope.dispose(),
  };
}
