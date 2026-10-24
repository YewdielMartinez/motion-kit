import { describe, expect, it } from 'vitest';
import { pupilOffset } from './face';

describe('pupilOffset', () => {
  it('apunta hacia el puntero y crece con la distancia hasta el máximo', () => {
    expect(pupilOffset(0, 0)).toEqual([0, 0]);
    expect(pupilOffset(200, 0)).toEqual([7, 0]);
    expect(pupilOffset(0, -800)).toEqual([0, -14]);
  });
});
