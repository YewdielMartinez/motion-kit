import { gsap, registerMotion } from '../core/gsap';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';

/*
 * Stepbro's modal drag (ported from Kayro): a surface follows a drag (or a pull
 * with the wheel) at half speed and shrinks as it goes down (1 − y/400); past
 * 100 px it is dismissed, otherwise it springs back (elastic.out(.5,.5), 0.5 s).
 * A drag starts after 6 px, ignores controls, scrollable areas that can still
 * scroll, popovers and [data-mk-no-drag]; with a [data-mk-drag-handle] only the
 * handle drags. The wheel dismisses at speed 1.5 past 16 px, or past 100 px.
 */

const START = 6;
const FOLLOW = 0.5;
const DISMISS = 100;
const SHRINK = 400;
const WHEEL_SPEED = 1.5;
const WHEEL_MIN = 16;
const WHEEL_IDLE = 90;
const WHEEL_COOLDOWN = 250;
const CONTROLS = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[contenteditable="true"]',
  '[role="button"]',
  '[role="slider"]',
  '[role="combobox"]',
  '[role="option"]',
  '[role="checkbox"]',
  '[role="menuitem"]',
].join(',');

/** The nearest element between `target` and `surface` that scrolls vertically. */
function scrollerOf(target: EventTarget | null, surface: HTMLElement) {
  let element = target instanceof Element ? target : null;
  while (element) {
    if (element.scrollHeight > element.clientHeight + 1) {
      const overflow = getComputedStyle(element).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') return element;
    }
    if (element === surface) break;
    element = element.parentElement;
  }
  return null;
}

const draggableFrom = (target: EventTarget | null, surface: HTMLElement) =>
  target instanceof Element &&
  !target.closest('[data-mk-no-drag], [popover]') &&
  !target.closest(CONTROLS) &&
  !(surface.querySelector('[data-mk-drag-handle]') && !target.closest('[data-mk-drag-handle]'));

export interface DragDismissOptions {
  /** Whether a gesture may start now (not while opening, saving or floating). */
  canDrag?: () => boolean;
  onDismiss: () => void;
}

/** Let `surface` be dragged away. Returns the function that detaches it. */
export function attachDragDismiss(surface: HTMLElement, { canDrag = () => true, onDismiss }: DragDismissOptions) {
  registerMotion();
  let pointer: number | null = null;
  let startX = 0;
  let startY = 0;
  let mode: 'drag' | 'scroll' | null = null;
  let pulled = 0;
  let base = { x: 0, y: 0, scale: 1 };
  let target: EventTarget | null = null;

  const noSelect = (event: Event) => event.preventDefault();
  const begin = () => {
    mode = 'drag';
    gsap.killTweensOf(surface, 'x,y,scale');
    base = {
      x: Number(gsap.getProperty(surface, 'x')) || 0,
      y: Number(gsap.getProperty(surface, 'y')) || 0,
      scale: Number(gsap.getProperty(surface, 'scaleX')) || 1,
    };
    window.getSelection?.()?.removeAllRanges();
    document.body.style.userSelect = 'none';
    document.addEventListener('selectstart', noSelect);
  };
  const follow = (dx: number, dy: number) => {
    pulled = dy * FOLLOW;
    gsap.set(surface, { x: base.x + dx * FOLLOW, y: base.y + pulled, scale: Math.max(0.1, base.scale * (1 - pulled / SHRINK)) });
  };
  const restore = () => gsap.to(surface, { x: 0, y: 0, scale: 1, duration: TIMING.drag.restore, ease: 'elastic.out(0.5,0.5)' });
  const release = () => {
    document.removeEventListener('selectstart', noSelect);
    document.body.style.userSelect = '';
    const dismiss = pulled > DISMISS;
    mode = null;
    pulled = 0;
    if (dismiss) onDismiss();
    else restore();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || pointer !== null || reduced() || !canDrag()) return;
    if (!draggableFrom(event.target, surface)) return;
    pointer = event.pointerId;
    target = event.target;
    startX = event.clientX;
    startY = event.clientY;
    mode = null;
    pulled = 0;
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== pointer || mode === 'scroll') return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (mode === null) {
      if (Math.abs(dx) < START && Math.abs(dy) < START) return;
      if (event.pointerType !== 'mouse') {
        // A touch decides between scrolling the content and dragging the surface.
        const scroller = scrollerOf(target, surface);
        if (scroller && Math.abs(dx) < Math.abs(dy) && !(dy > 0 && scroller.scrollTop <= 0)) {
          mode = 'scroll';
          return;
        }
      }
      begin();
    }
    if (event.cancelable) event.preventDefault();
    follow(dx, dy);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    target = null;
    if (mode !== 'drag') {
      mode = null;
      return;
    }
    // The click that ends a drag does not reach what is under the pointer.
    const swallow = (click: Event) => {
      click.stopPropagation();
      click.preventDefault();
    };
    window.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50);
    release();
  };

  // Pulling down with the wheel (scrolling up past the top) drags it as well.
  let wheeling = false;
  let wheelPull = 0;
  let wheelSpeed = 0;
  let lastWheel = 0;
  let idle: ReturnType<typeof setTimeout> | undefined;
  let quietUntil = 0;
  const deltaOf = (event: WheelEvent) =>
    event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * innerHeight : event.deltaY;
  function endWheel(dismiss: boolean, at: number) {
    window.removeEventListener('wheel', onWheelCapture, { capture: true });
    clearTimeout(idle);
    wheeling = false;
    quietUntil = at + WHEEL_COOLDOWN;
    pulled = 0;
    wheelPull = 0;
    wheelSpeed = 0;
    lastWheel = 0;
    document.body.style.userSelect = '';
    if (dismiss) onDismiss();
    else restore();
  }
  function stepWheel(event: WheelEvent) {
    const amount = -deltaOf(event);
    const elapsed = lastWheel ? Math.max(1, event.timeStamp - lastWheel) : 16;
    lastWheel = event.timeStamp;
    wheelSpeed = wheelSpeed * 0.4 + (amount / elapsed) * 0.6;
    wheelPull = Math.max(0, wheelPull + amount);
    follow(0, wheelPull);
    if ((wheelSpeed > WHEEL_SPEED && pulled > WHEEL_MIN) || pulled > DISMISS) {
      endWheel(true, event.timeStamp);
      return;
    }
    clearTimeout(idle);
    idle = setTimeout(() => wheeling && endWheel(false, performance.now()), WHEEL_IDLE);
  }
  function onWheelCapture(event: WheelEvent) {
    if (!wheeling) return;
    event.preventDefault();
    event.stopPropagation();
    stepWheel(event);
  }
  const onWheel = (event: WheelEvent) => {
    if (wheeling || reduced() || !canDrag()) return;
    const up = deltaOf(event) < 0;
    const scroller = scrollerOf(event.target, surface);
    const canScroll = scroller
      ? up
        ? scroller.scrollTop > 0
        : scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1
      : false;
    if (canScroll || !up || event.timeStamp < quietUntil) return;
    if (event.target instanceof Element && event.target.closest('[data-mk-no-drag], [popover]')) return;
    event.preventDefault();
    wheeling = true;
    wheelPull = 0;
    wheelSpeed = 0;
    lastWheel = 0;
    begin();
    mode = null;
    window.addEventListener('wheel', onWheelCapture, { passive: false, capture: true });
    stepWheel(event);
  };

  surface.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  surface.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    surface.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    surface.removeEventListener('wheel', onWheel);
    window.removeEventListener('wheel', onWheelCapture, { capture: true });
    clearTimeout(idle);
    document.removeEventListener('selectstart', noSelect);
    document.body.style.userSelect = '';
  };
}
