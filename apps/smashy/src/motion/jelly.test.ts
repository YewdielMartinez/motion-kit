import { describe, expect, it } from 'vitest';
import { JELLY_REST, jellyPath } from './jelly';

describe('jellyPath', () => {
  it('cierra la ola por arriba en el viewBox 0 0 1536 300', () => {
    expect(jellyPath([155, 45, 175, 96, 146, 111, 98])).toBe('M1536 0 H0 V155 S184 45 461 175 S860 96 1121 146 S1413 111 1536 98 V0 Z');
  });
  it('el reposo tiene los siete valores de altura', () => {
    expect(JELLY_REST).toHaveLength(7);
  });
});
