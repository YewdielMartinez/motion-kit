import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * Swipe actions: a horizontal drag on a list row ([data-mk-swipe-row]) slides
 * its face ([data-mk-swipe-content]) aside and shows the actions behind it
 * ([data-mk-swipe-actions="left|right"] with buttons [data-mk-swipe-action]).
 * The icons grow as the drag passes the opening point; letting go snaps the row
 * open or shut on the swing curve. A long swipe (60 %) runs the side's primary
 * action: the face slides out and, for [data-mk-swipe-remove] actions, the row
 * folds away (blur, height to 0) before mk:action fires so the app can drop it.
 * One row open at a time; Escape or a tap elsewhere shuts it. The actions are
 * real buttons: focusing one opens its row. Vertical scrolling stays native.
 */

export type SwipeSide = 'left' | 'right';

export interface SwipeActionsOptions {
  /** Share of the row width that runs the primary action (default .6; 0 turns it off). */
  fullSwipe?: number;
  onAction?: (action: string, row: HTMLElement) => void;
}

export interface SwipeActionsInstance extends Instance {
  open(row: HTMLElement, side: SwipeSide): void;
  close(): void;
  readonly openRow: HTMLElement | null;
}

const ROW = '[data-mk-swipe-row]';
const SLOP = 8;

export function createSwipeActions(root: HTMLElement | null, options: SwipeActionsOptions = {}): SwipeActionsInstance {
  if (!root) return inert({ open() {}, close() {}, openRow: null });
  registerMotion();
  const scope = createScope();
  const full = Number.isFinite(options.fullSwipe) ? Math.max(0, Math.min(0.95, options.fullSwipe!)) : 0.6;
  scope.attr(root, 'data-mk-ready', '');

  let current: { row: HTMLElement; side: SwipeSide } | null = null;
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  const touched = new Set<HTMLElement>();
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    for (const element of touched) {
      gsap.set(element, { clearProps: 'transform,height,opacity,filter,marginTop,marginBottom,paddingTop,paddingBottom,overflow' });
      element.removeAttribute('data-mk-open');
      element.removeAttribute('data-mk-armed');
      element.style.removeProperty('--mk-swipe-reveal');
      if (element.getAttribute('style') === '') element.removeAttribute('style');
    }
  });

  const parts = (row: HTMLElement) => ({
    face: row.querySelector<HTMLElement>('[data-mk-swipe-content]'),
    left: row.querySelector<HTMLElement>('[data-mk-swipe-actions="left"]'),
    right: row.querySelector<HTMLElement>('[data-mk-swipe-actions="right"]'),
  });
  const widthOf = (actions: HTMLElement | null) => actions?.getBoundingClientRect().width || actions?.offsetWidth || 0;
  const primaryOf = (actions: HTMLElement | null) => actions?.querySelector<HTMLButtonElement>('[data-mk-swipe-primary]') ?? (actions?.dataset.mkSwipeActions === 'right' ? actions.querySelector<HTMLButtonElement>('[data-mk-swipe-action]:last-of-type') : actions?.querySelector<HTMLButtonElement>('[data-mk-swipe-action]')) ?? null;

  const move = (row: HTMLElement, x: number, animate: boolean) => {
    const { face } = parts(row);
    if (!face) return;
    touched.add(face);
    touched.add(row);
    if (!animate || reduced()) gsap.set(face, { x });
    else keep(gsap.to(face, { x, duration: 0.5, ease: EASE.swatch, overwrite: 'auto' }));
  };

  const close = (animate = true) => {
    if (!current) return;
    const { row } = current;
    current = null;
    row.removeAttribute('data-mk-open');
    row.removeAttribute('data-mk-armed');
    row.style.removeProperty('--mk-swipe-reveal');
    move(row, 0, animate);
  };

  const open = (row: HTMLElement, side: SwipeSide, animate = true) => {
    if (scope.disposed || !root.contains(row)) return;
    const actions = parts(row)[side];
    if (!actions) return;
    if (current && current.row !== row) close();
    current = { row, side };
    row.setAttribute('data-mk-open', side);
    row.style.setProperty('--mk-swipe-reveal', '1');
    touched.add(row);
    move(row, side === 'left' ? widthOf(actions) : -widthOf(actions), animate);
    root.dispatchEvent(new CustomEvent('mk:open', { bubbles: true, detail: { row, side } }));
  };

  /** Run an action: emit; a removing action folds the row away first. */
  const run = (button: HTMLButtonElement, row: HTMLElement, swiped: boolean) => {
    const action = button.dataset.mkSwipeAction ?? button.textContent?.trim() ?? '';
    const emit = () => {
      options.onAction?.(action, row);
      root.dispatchEvent(new CustomEvent('mk:action', { bubbles: true, detail: { action, row } }));
    };
    keep(press(button));
    if (!button.hasAttribute('data-mk-swipe-remove')) {
      if (current?.row === row) close();
      return emit();
    }
    current = null;
    row.removeAttribute('data-mk-open');
    touched.add(row);
    if (reduced()) {
      gsap.set(row, { height: 0, opacity: 0, overflow: 'hidden', paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0 });
      return emit();
    }
    const { face } = parts(row);
    const width = row.getBoundingClientRect().width || 400;
    const side = Number(gsap.getProperty(face, 'x')) >= 0 ? 1 : -1;
    keep(
      gsap
        .timeline({ onComplete: emit })
        .to(face, { x: side * width * (swiped ? 1.05 : 1), duration: 0.3, ease: 'power2.in' })
        .to(row, { height: 0, opacity: 0, filter: 'blur(16px)', paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, overflow: 'hidden', duration: 0.25, ease: 'power2.in' }),
    );
  };

  // The drag.
  /** The click that ends a drag is not a tap. */
  let dragged = false;
  let drag: { row: HTMLElement; x0: number; y0: number; start: number; id: number; horizontal: boolean | null } | null = null;
  scope.on(root, 'pointerdown', (event) => {
    const pointer = event as PointerEvent;
    if (pointer.button !== 0) return;
    const target = pointer.target as Element | null;
    if (target?.closest('[data-mk-swipe-action], a, input, select, textarea')) return;
    const row = target?.closest<HTMLElement>(ROW);
    const face = row && parts(row).face;
    if (!row || !face || !root.contains(row)) return;
    gsap.killTweensOf(face, 'x');
    drag = { row, x0: pointer.clientX, y0: pointer.clientY, start: Number(gsap.getProperty(face, 'x')) || 0, id: pointer.pointerId, horizontal: null };
  });
  scope.on(root, 'pointermove', (event) => {
    const pointer = event as PointerEvent;
    if (!drag || pointer.pointerId !== drag.id) return;
    const dx = pointer.clientX - drag.x0;
    const dy = pointer.clientY - drag.y0;
    if (drag.horizontal === null) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      drag.horizontal = Math.abs(dx) > Math.abs(dy);
      if (!drag.horizontal) {
        drag = null;
        return;
      }
      if (current && current.row !== drag.row) close();
      (pointer.target as Element).setPointerCapture?.(pointer.pointerId);
      drag.row.setAttribute('data-mk-dragging', '');
    }
    const { left, right } = parts(drag.row);
    let x = drag.start + dx;
    // No actions on a side: it resists.
    if ((x > 0 && !left) || (x < 0 && !right)) x *= 0.15;
    const actions = x > 0 ? left : right;
    const reach = widthOf(actions);
    const width = drag.row.getBoundingClientRect().width || 1;
    // Past the actions the drag slows down, unless a long swipe is on.
    if (reach && Math.abs(x) > reach && !full) x = Math.sign(x) * (reach + (Math.abs(x) - reach) * 0.3);
    drag.row.toggleAttribute('data-mk-armed', Boolean(full) && Math.abs(x) >= width * full);
    drag.row.style.setProperty('--mk-swipe-reveal', String(Math.min(1, reach ? Math.abs(x) / reach : 0)));
    touched.add(drag.row);
    move(drag.row, x, false);
  });
  const release = (event: Event) => {
    const pointer = event as PointerEvent;
    if (!drag || pointer.pointerId !== drag.id) return;
    const { row, horizontal } = drag;
    drag = null;
    row.removeAttribute('data-mk-dragging');
    if (!horizontal) return;
    dragged = true;
    setTimeout(() => (dragged = false), 0);
    const face = parts(row).face!;
    const x = Number(gsap.getProperty(face, 'x')) || 0;
    const side: SwipeSide = x > 0 ? 'left' : 'right';
    const actions = parts(row)[side];
    const width = row.getBoundingClientRect().width || 1;
    row.removeAttribute('data-mk-armed');
    const primary = primaryOf(actions);
    if (full && actions && primary && Math.abs(x) >= width * full) return run(primary, row, true);
    if (actions && Math.abs(x) > widthOf(actions) / 2) open(row, side);
    else {
      if (current?.row === row) current = null;
      row.removeAttribute('data-mk-open');
      row.style.removeProperty('--mk-swipe-reveal');
      move(row, 0, true);
    }
  };
  scope.on(root, 'pointerup', release);
  scope.on(root, 'pointercancel', release);
  // A click after a drag is not a tap on the row.
  scope.on(
    root,
    'click',
    (event) => {
      if (dragged) {
        dragged = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-mk-swipe-action]');
      const row = button?.closest<HTMLElement>(ROW);
      if (button && row && root.contains(row)) {
        run(button, row, false);
        return;
      }
      if (current && !(event.target as Element | null)?.closest('[data-mk-swipe-actions]')) {
        const inside = (event.target as Element | null)?.closest(ROW) === current.row;
        close();
        if (inside) event.preventDefault();
      }
    },
    true,
  );
  scope.on(document, 'pointerdown', (event) => {
    if (current && !current.row.contains(event.target as Node)) close();
  });
  scope.on(root, 'keydown', (event) => {
    if ((event as KeyboardEvent).key === 'Escape' && current) {
      const row = current.row;
      close();
      parts(row).face?.focus?.();
    }
  });
  // Keyboard: focusing an action opens its row.
  scope.on(root, 'focusin', (event) => {
    const actions = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-swipe-actions]');
    const row = actions?.closest<HTMLElement>(ROW);
    if (actions && row && current?.row !== row) open(row, actions.dataset.mkSwipeActions as SwipeSide);
  });
  scope.on(root, 'focusout', (event) => {
    const next = (event as FocusEvent).relatedTarget as Element | null;
    if (current && !current.row.contains(next)) close();
  });

  return {
    open: (row, side) => open(row, side),
    close: () => close(),
    get openRow() {
      return current?.row ?? null;
    },
    destroy: () => scope.dispose(),
  };
}
