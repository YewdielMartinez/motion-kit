import { describe, expect, it } from 'vitest';
import { magnetOffset, repelOffset } from './forces';

describe('repelOffset', () => {
  it('empuja lejos del puntero, más cuanto más cerca', () => {
    const [x, y] = repelOffset(50, 0, 140, 18);
    expect(x).toBeCloseTo((1 - 50 / 140) * 18);
    expect(y).toBe(0);
  });
  it('fuera del radio o encima exacto no mueve', () => {
    expect(repelOffset(200, 0, 140, 18)).toEqual([0, 0]);
    expect(repelOffset(0, 0, 140, 18)).toEqual([0, 0]);
  });
});

describe('magnetOffset', () => {
  it('atrae hacia el puntero de forma lineal hasta el radio', () => {
    expect(magnetOffset(-100, 0, 200, 12)).toEqual([6, -0]);
    expect(magnetOffset(0, 50, 100, 12)).toEqual([-0, -6]);
  });
  it('fuera del radio vuelve a 0', () => {
    expect(magnetOffset(300, 0, 200, 12)).toEqual([0, 0]);
  });
});
