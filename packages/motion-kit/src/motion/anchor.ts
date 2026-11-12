/*
 * Place an anchored surface (menu, popover, anchored dialog) next to its
 * opener, inside the visible area: on the preferred side (default under it,
 * left aligned: 'bottom-start'), flipped to the opposite side when its own has
 * no room and the other has more, beside it when neither fits (never covering
 * it), and slid along the edge to stay `edge` px inside the viewport and the
 * opener's clipping ancestors. The viewport is the layout viewport without the
 * system scrollbar (documentElement.clientWidth), so nothing lands under it.
 * The surface is measured by its layout size (offsetWidth/Height), so a
 * surface mid-morph (transformed) still measures what it will be.
 * Under 680 px the stylesheet's centred surface wins, so the inline place is
 * cleared (unless `phone: true`).
 */

const EDGE = 8;
const GAP = 8;
const PHONE = 680;
/** Shorthands and longhands: some engines keep the longhands of a removed shorthand. */
const PLACED = ['top', 'left', 'right', 'bottom', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left'];

export interface Viewport {
  width: number;
  height: number;
}

export type AnchorSide = 'top' | 'bottom' | 'left' | 'right';
export type AnchorPlacement = AnchorSide | `${AnchorSide}-start` | `${AnchorSide}-end`;

export interface AnchorOptions {
  /** Preferred side and alignment (default 'bottom-start': under the opener, flush with its left edge). */
  placement?: AnchorPlacement;
  /** Space between opener and surface (default 8). */
  gap?: number;
  /** Distance kept from the visible area's edges (default 8). */
  edge?: number;
  /** Its clipping ancestors (overflow other than visible) bound the area too. */
  clip?: Element | null;
  /** Keep the inline place on phones too (non-modal surfaces, which the stylesheet does not centre). */
  phone?: boolean;
}

export interface AnchorResult {
  side: AnchorSide;
  top: number;
  left: number;
}

interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const OPPOSITE: Record<AnchorSide, AnchorSide> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/** The visible part of the page: the viewport without its scrollbars. */
export function visibleViewport(): Viewport {
  const root = typeof document !== 'undefined' ? document.documentElement : null;
  return { width: root?.clientWidth || innerWidth, height: root?.clientHeight || innerHeight };
}

/** The viewport cut by every ancestor of `element` that clips its overflow. */
export function clippingArea(element: Element | null | undefined, view: Viewport = visibleViewport()): Area {
  const area = { left: 0, top: 0, right: view.width, bottom: view.height };
  for (let node = element?.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const style = getComputedStyle(node);
    // The longhands, or the shorthand where they are not expanded (jsdom).
    const [shortX, shortY = shortX] = (style.overflow || 'visible').trim().split(/\s+/);
    const clipX = (style.overflowX && style.overflowX !== 'visible' ? style.overflowX : shortX) !== 'visible';
    const clipY = (style.overflowY && style.overflowY !== 'visible' ? style.overflowY : shortY) !== 'visible';
    if (!clipX && !clipY) continue;
    const box = node.getBoundingClientRect();
    if (!box.width && !box.height) continue;
    if (clipX) {
      area.left = Math.max(area.left, box.left);
      area.right = Math.min(area.right, box.right);
    }
    if (clipY) {
      area.top = Math.max(area.top, box.top);
      area.bottom = Math.min(area.bottom, box.bottom);
    }
  }
  return area;
}

const sizeOf = (surface: HTMLElement) => {
  if (surface.offsetWidth || surface.offsetHeight) return { width: surface.offsetWidth, height: surface.offsetHeight };
  const box = surface.getBoundingClientRect();
  return { width: box.width, height: box.height };
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export function anchorSurface(surface: HTMLElement, origin: DOMRect | null | undefined, viewport?: Viewport, options: AnchorOptions = {}): AnchorResult | null {
  const view = viewport ?? visibleViewport();
  if (!origin || (view.width < PHONE && !options.phone)) {
    clearAnchor(surface);
    return null;
  }
  const { placement = 'bottom-start', gap = GAP, edge = EDGE } = options;
  const [preferred, align = 'center'] = placement.split('-') as [AnchorSide, ('start' | 'end')?];
  const box = sizeOf(surface);
  const screen = { left: 0, top: 0, right: view.width, bottom: view.height };
  const clipped = options.clip ? clippingArea(options.clip, view) : screen;
  // A clipping box too small to hold the surface on an axis gives way to the viewport there.
  const area = {
    left: clipped.right - clipped.left >= box.width + edge * 2 ? clipped.left : screen.left,
    right: clipped.right - clipped.left >= box.width + edge * 2 ? clipped.right : screen.right,
    top: clipped.bottom - clipped.top >= box.height + edge * 2 ? clipped.top : screen.top,
    bottom: clipped.bottom - clipped.top >= box.height + edge * 2 ? clipped.bottom : screen.bottom,
  };
  const room: Record<AnchorSide, number> = {
    top: origin.top - gap - edge - area.top,
    bottom: area.bottom - origin.bottom - gap - edge,
    left: origin.left - gap - edge - area.left,
    right: area.right - origin.right - gap - edge,
  };
  const need = (side: AnchorSide) => (side === 'top' || side === 'bottom' ? box.height : box.width);
  const fits = (side: AnchorSide) => room[side] >= need(side);
  const cross: AnchorSide[] = preferred === 'top' || preferred === 'bottom' ? ['right', 'left'] : ['bottom', 'top'];
  const side =
    [preferred, OPPOSITE[preferred], ...cross].find(fits) ??
    // Nothing fits: the side with the most room on the preferred axis, then slid inside.
    (room[OPPOSITE[preferred]] > room[preferred] ? OPPOSITE[preferred] : preferred);
  const vertical = side === 'top' || side === 'bottom';
  // On a cross side the alignment follows the axis: start = top edge, end = bottom edge.
  const along = (start: number, size: number, length: number) => (align === 'start' ? start : align === 'end' ? start + size - length : start + size / 2 - length / 2);
  let top: number;
  let left: number;
  if (vertical) {
    top = side === 'bottom' ? origin.bottom + gap : origin.top - gap - box.height;
    left = along(origin.left, origin.width, box.width);
  } else {
    left = side === 'right' ? origin.right + gap : origin.left - gap - box.width;
    top = along(origin.top, origin.height, box.height);
  }
  // Shift: inside the area on both axes (the main axis only moves when nothing fit).
  left = clamp(left, area.left + edge, Math.max(area.left + edge, area.right - edge - box.width));
  top = clamp(top, area.top + edge, Math.max(area.top + edge, area.bottom - edge - box.height));
  top = Math.round(top);
  left = Math.round(left);
  Object.assign(surface.style, { margin: '0', top: `${top}px`, left: `${left}px`, right: 'auto', bottom: 'auto' });
  surface.setAttribute('data-mk-side', side);
  return { side, top, left };
}

/** Remove the inline place anchorSurface wrote. */
export function clearAnchor(surface: HTMLElement) {
  for (const side of PLACED) surface.style.removeProperty(side);
  surface.removeAttribute('data-mk-side');
}
