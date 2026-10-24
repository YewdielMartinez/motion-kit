import { describe, expect, it } from 'vitest';
import { cardDelay } from './card-entrance';

describe('cardDelay (CRAV: (i%3)*.1 + .05*floor(i/3))', () => {
  it('escalona columnas y filas', () => {
    expect(cardDelay(0)).toBe(0);
    expect(cardDelay(1)).toBeCloseTo(0.1);
    expect(cardDelay(3)).toBeCloseTo(0.05);
    expect(cardDelay(5)).toBeCloseTo(0.25);
  });
});
