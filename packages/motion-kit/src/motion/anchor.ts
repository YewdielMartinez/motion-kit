/*
 * Place an anchored surface (menu, anchored dialog) under its opener, left
 * aligned with it, inside the viewport: above when there is no room below,
 * beside it when neither fits (never covering it), else as low as it can go.
 * Under 680 px the stylesheet's full-screen sheet wins, so the inline place is cleared.
 */

const EDGE = 16;
const GAP = 8;
const PHONE = 680;
/** Shorthands and longhands: some engines keep the longhands of a removed shorthand. */
const PLACED = ['top', 'left', 'right', 'bottom', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left'];

export interface Viewport {
  width: number;
  height: number;
}

export function anchorSurface(surface: HTMLElement, origin: DOMRect | null | undefined, viewport?: Viewport) {
  const view = viewport ?? { width: innerWidth, height: innerHeight };
  if (!origin || view.width < PHONE) {
    for (const side of PLACED) surface.style.removeProperty(side);
    return;
  }
  const box = surface.getBoundingClientRect();
  const clampLeft = (value: number) => Math.max(EDGE, Math.min(value, view.width - box.width - EDGE));
  const below = origin.bottom + GAP;
  const above = origin.top - GAP - box.height;
  const lowest = Math.max(EDGE, view.height - box.height - EDGE);
  const besideRight = origin.right + GAP;
  const besideLeft = origin.left - GAP - box.width;
  let top: number;
  let left: number;
  if (below <= lowest) [top, left] = [below, clampLeft(origin.left)];
  else if (above >= EDGE) [top, left] = [above, clampLeft(origin.left)];
  else if (besideRight + box.width <= view.width - EDGE) [top, left] = [Math.min(Math.max(EDGE, origin.top), lowest), besideRight];
  else if (besideLeft >= EDGE) [top, left] = [Math.min(Math.max(EDGE, origin.top), lowest), besideLeft];
  else [top, left] = [lowest, clampLeft(origin.left)];
  Object.assign(surface.style, { margin: '0', top: `${Math.round(top)}px`, left: `${Math.round(left)}px`, right: 'auto', bottom: 'auto' });
}

/** Remove the inline place anchorSurface wrote. */
export function clearAnchor(surface: HTMLElement) {
  for (const side of PLACED) surface.style.removeProperty(side);
}
