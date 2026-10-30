import { describe, expect, test } from 'vitest';
import { createSizes } from '../src/core/virtual';

describe('windowing', () => {
  test('offsets, total and the row at a position', () => {
    const sizes = createSizes([10, 20, 30, 40]);
    expect([sizes.offset(0), sizes.offset(2), sizes.offset(4), sizes.total()]).toEqual([0, 30, 100, 100]);
    expect([sizes.indexAt(0), sizes.indexAt(29.9), sizes.indexAt(30), sizes.indexAt(99), sizes.indexAt(500), sizes.indexAt(-5)]).toEqual([0, 1, 2, 3, 3, 0]);
  });

  test('a measured row moves the ones after it', () => {
    const sizes = createSizes(Array(1000).fill(48));
    expect(sizes.offset(500)).toBe(24_000);
    expect(sizes.set(10, 100)).toBe(true);
    expect(sizes.set(10, 100)).toBe(false);
    expect([sizes.offset(10), sizes.offset(11), sizes.total()]).toEqual([480, 580, 48_052]);
  });

  test('the rows in view, with overscan, inside the list', () => {
    const sizes = createSizes(Array(100_000).fill(40));
    expect(sizes.range(0, 400, 5)).toEqual({ start: 0, end: 15 });
    expect(sizes.range(40_000, 400, 5)).toEqual({ start: 995, end: 1015 });
    expect(sizes.range(4_000_000, 400, 5)).toEqual({ start: 99_994, end: 100_000 });
    expect(createSizes([]).range(0, 400, 5)).toEqual({ start: 0, end: 0 });
  });
});
