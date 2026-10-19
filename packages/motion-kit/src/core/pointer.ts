import { gsap } from 'gsap';

/** Live pointer position (viewport px) plus movement accumulated since the last frame. */
export const pointer = { x: 0, y: 0, active: false };

let mx = 0;
let my = 0;
let lastX: number | null = null;
let lastY: number | null = null;
let users = 0;

function onMove(e: PointerEvent) {
  if (lastX !== null && lastY !== null) {
    mx += e.clientX - lastX;
    my += e.clientY - lastY;
  }
  lastX = pointer.x = e.clientX;
  lastY = pointer.y = e.clientY;
  pointer.active = true;
}

function onOut(e: PointerEvent) {
  if (e.relatedTarget) return;
  pointer.active = false;
  lastX = lastY = null;
}

/** Start tracking (reference-counted). Call the returned function when the recipe is destroyed. */
export function bindPointer(): () => void {
  if (users++ === 0) {
    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut);
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--users > 0) return;
    removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerout', onOut);
    pointer.active = false;
    lastX = lastY = null;
    mx = my = 0;
  };
}

let frameMovement = { mx: 0, my: 0 };
let movementFrame = -1;

/**
 * Pointer movement since the previous animation frame. Every caller in the same
 * frame gets the same value (two recipes on a page both feel the pointer); the
 * next frame starts again from what moved since.
 */
export function takeMovement() {
  const frame = gsap.ticker.frame;
  if (frame !== movementFrame) {
    movementFrame = frame;
    frameMovement = { mx, my };
    mx = my = 0;
  }
  return frameMovement;
}
