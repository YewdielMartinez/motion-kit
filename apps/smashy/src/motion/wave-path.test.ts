import { describe, expect, it } from 'vitest';
import { COLLAPSED, FLAT_BOTTOM, FULL, coverPath, revealPath } from './wave-path';

describe('wave-path', () => {
  it('reproduce los paths exactos de CRAV', () => {
    expect(FLAT_BOTTOM).toBe('M -1 101 L 101 101 L 101 101 Q 50 101 -1 101 Z');
    expect(FULL).toBe('M -1 -1 L 101 -1 L 101 101 Q 50 101 -1 101 Z');
    expect(COLLAPSED).toBe('M -1 -1 L 101 -1 L 101 -1 Q 50 -1 -1 -1 Z');
  });
  it('mueve bordes y centro por separado', () => {
    expect(coverPath({ l: 40, c: 10, r: 40 })).toBe('M -1 101 L 101 101 L 101 40 Q 50 10 -1 40 Z');
    expect(revealPath({ l: 20, c: 60, r: 20 })).toBe('M -1 -1 L 101 -1 L 101 20 Q 50 60 -1 20 Z');
  });
});
