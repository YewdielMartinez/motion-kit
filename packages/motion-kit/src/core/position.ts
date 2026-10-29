/*
 * Floating placement (tooltip, chart-tooltip, listboxes): a box of `size` goes
 * next to `anchor` on the preferred side, flips to the opposite side when its
 * own has no room and the other has more ('auto' takes the roomiest side),
 * slides along the edge to stay `edge` px inside the viewport, and reports
 * where an arrow should point (the anchor's centre, kept off the corners).
 * Pure: the callers measure and write the result.
 */

export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Placement = Side | 'auto';

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PlaceOptions {
  placement?: Placement;
  /** Space between anchor and box (default 8). */
  gap?: number;
  /** Distance kept from the viewport edges (default 8). */
  edge?: number;
  /** Along the edge: centred on the anchor (default) or flush with its start or end. */
  align?: 'center' | 'start' | 'end';
  /** The arrow stays this far from the box's corners (default 12). */
  arrowPad?: number;
  viewport?: { width: number; height: number };
}

export interface Placed {
  side: Side;
  /** Viewport coordinates of the box's top-left corner. */
  x: number;
  y: number;
  /** Arrow position along the box's edge facing the anchor, in px from its start. */
  arrow: number;
}

export const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const round = (n: number) => Math.round(n * 100) / 100;

export function place(anchor: Box, size: { width: number; height: number }, options: PlaceOptions = {}): Placed {
  const { placement = 'top', gap = 8, edge = 8, align = 'center', arrowPad = 12 } = options;
  const view = options.viewport ?? { width: innerWidth, height: innerHeight };
  const room: Record<Side, number> = {
    top: anchor.top - gap - edge,
    bottom: view.height - (anchor.top + anchor.height) - gap - edge,
    left: anchor.left - gap - edge,
    right: view.width - (anchor.left + anchor.width) - gap - edge,
  };
  const need = (side: Side) => (side === 'top' || side === 'bottom' ? size.height : size.width);
  let side: Side;
  if (placement === 'auto') {
    const order: Side[] = ['top', 'bottom', 'right', 'left'];
    side = order.find((candidate) => room[candidate] >= need(candidate)) ?? order.reduce((best, candidate) => (room[candidate] - need(candidate) > room[best] - need(best) ? candidate : best));
  } else {
    side = placement;
    if (room[side] < need(side) && room[OPPOSITE[side]] > room[side]) side = OPPOSITE[side];
  }
  const vertical = side === 'top' || side === 'bottom';
  let x: number;
  let y: number;
  if (vertical) {
    y = side === 'top' ? anchor.top - gap - size.height : anchor.top + anchor.height + gap;
    x = align === 'start' ? anchor.left : align === 'end' ? anchor.left + anchor.width - size.width : anchor.left + anchor.width / 2 - size.width / 2;
    x = clamp(x, edge, view.width - edge - size.width);
  } else {
    x = side === 'left' ? anchor.left - gap - size.width : anchor.left + anchor.width + gap;
    y = align === 'start' ? anchor.top : align === 'end' ? anchor.top + anchor.height - size.height : anchor.top + anchor.height / 2 - size.height / 2;
    y = clamp(y, edge, view.height - edge - size.height);
  }
  const length = vertical ? size.width : size.height;
  const centre = vertical ? anchor.left + anchor.width / 2 - x : anchor.top + anchor.height / 2 - y;
  const pad = Math.min(arrowPad, length / 2);
  return { side, x: round(x), y: round(y), arrow: round(clamp(centre, pad, length - pad)) };
}

/** The point the box should grow from: its edge facing the anchor, at the arrow. */
export function originOf({ side, arrow }: Placed): string {
  if (side === 'top') return `${arrow}px 100%`;
  if (side === 'bottom') return `${arrow}px 0%`;
  if (side === 'left') return `100% ${arrow}px`;
  return `0% ${arrow}px`;
}
