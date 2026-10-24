import { describe, expect, it } from 'vitest';
import { edgePath } from './wave-edge';

describe('edgePath', () => {
  it('cierra la onda por abajo en el viewBox 0 0 100 20', () => {
    expect(edgePath(10, 6, 14)).toBe('M0 10 C 25 6, 75 14, 100 10 V 20 H 0 Z');
  });
});
