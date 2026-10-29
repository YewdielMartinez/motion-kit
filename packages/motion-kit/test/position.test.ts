import { describe, expect, test } from 'vitest';
import { originOf, place } from '../src/core/position';

const view = { width: 1000, height: 800 };
const anchor = { left: 450, top: 400, width: 100, height: 40 };

describe('floating placement', () => {
  test('the preferred side, centred on the anchor, with the arrow at its centre', () => {
    const placed = place(anchor, { width: 200, height: 50 }, { placement: 'top', viewport: view });
    expect(placed).toEqual({ side: 'top', x: 400, y: 342, arrow: 100 });
    expect(originOf(placed)).toBe('100px 100%');
    expect(place(anchor, { width: 200, height: 50 }, { placement: 'right', viewport: view })).toMatchObject({ side: 'right', x: 558, y: 395 });
  });

  test('flips when its side has no room and the other has more', () => {
    const high = { ...anchor, top: 20 };
    expect(place(high, { width: 200, height: 50 }, { placement: 'top', viewport: view }).side).toBe('bottom');
    const low = { ...anchor, top: 760 };
    expect(place(low, { width: 200, height: 50 }, { placement: 'bottom', viewport: view }).side).toBe('top');
    const left = { ...anchor, left: 10 };
    expect(place(left, { width: 200, height: 50 }, { placement: 'left', viewport: view }).side).toBe('right');
  });

  test('slides along the edge to stay inside, keeping the arrow on the anchor and off the corners', () => {
    const corner = { left: 0, top: 400, width: 30, height: 30 };
    const placed = place(corner, { width: 200, height: 40 }, { placement: 'top', viewport: view, edge: 8 });
    expect(placed.x).toBe(8);
    expect(placed.arrow).toBe(12);
    const right = { left: 980, top: 400, width: 20, height: 20 };
    expect(place(right, { width: 200, height: 40 }, { placement: 'bottom', viewport: view }).x).toBe(792);
  });

  test("'auto' takes a side that fits, top first; start and end alignment", () => {
    expect(place(anchor, { width: 200, height: 50 }, { placement: 'auto', viewport: view }).side).toBe('top');
    expect(place({ ...anchor, top: 10 }, { width: 200, height: 50 }, { placement: 'auto', viewport: view }).side).toBe('bottom');
    expect(place(anchor, { width: 200, height: 50 }, { placement: 'bottom', align: 'start', viewport: view }).x).toBe(450);
    expect(place(anchor, { width: 200, height: 50 }, { placement: 'bottom', align: 'end', viewport: view }).x).toBe(350);
  });
});
