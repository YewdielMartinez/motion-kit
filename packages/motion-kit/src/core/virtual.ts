/*
 * Windowing (virtual-list), the pure part: the top of each row from their
 * heights (one fixed height, or measured ones with an estimate for the rest),
 * the total height, and which rows a scroll position shows. The running sums
 * are filled lazily from the first changed row, and finding the row at a
 * position is a binary search over them (about 17 steps for 100 000 rows).
 */

export interface VirtualRange {
  /** First row drawn. */
  start: number;
  /** One past the last row drawn. */
  end: number;
}

export interface VirtualSizes {
  readonly count: number;
  get(index: number): number;
  /** A row's height; true when it changed. */
  set(index: number, height: number): boolean;
  /** The top of a row (the sum of the heights before it). */
  offset(index: number): number;
  total(): number;
  /** The row at a vertical position (clamped to the list). */
  indexAt(y: number): number;
  /** The rows that cover y … y + height, with `overscan` more on each side. */
  range(y: number, height: number, overscan?: number): VirtualRange;
}

export function createSizes(heights: number[]): VirtualSizes {
  const sizes = heights.map((height) => (Number.isFinite(height) && height > 0 ? height : 0));
  const count = sizes.length;
  const sums = new Float64Array(count + 1);
  // sums[0..valid] are right.
  let valid = 0;
  const ensure = (index: number) => {
    for (let i = valid; i < index; i++) sums[i + 1] = sums[i]! + sizes[i]!;
    if (index > valid) valid = index;
  };
  const indexAt = (y: number) => {
    if (!count) return 0;
    ensure(count);
    let low = 0;
    let high = count - 1;
    // The last row whose top is at or above y.
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (sums[middle]! <= y) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  return {
    count,
    get: (index) => sizes[index] ?? 0,
    set(index, height) {
      if (index < 0 || index >= count || !Number.isFinite(height) || height < 0 || sizes[index] === height) return false;
      sizes[index] = height;
      if (valid > index) valid = index;
      return true;
    },
    offset(index) {
      const at = Math.max(0, Math.min(count, index));
      ensure(at);
      return sums[at]!;
    },
    total() {
      ensure(count);
      return sums[count]!;
    },
    indexAt,
    range(y, height, overscan = 0) {
      if (!count) return { start: 0, end: 0 };
      const start = indexAt(Math.max(0, y));
      const last = indexAt(Math.max(0, y + Math.max(0, height) - 0.5));
      return { start: Math.max(0, start - overscan), end: Math.min(count, last + 1 + overscan) };
    },
  };
}
