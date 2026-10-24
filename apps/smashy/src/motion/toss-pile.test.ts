import { describe, expect, it } from 'vitest';
import { shouldToss } from './toss-pile';

describe('shouldToss', () => {
  it('lanza pasado 120 px', () => expect(shouldToss(121, 0, 0, 0)).toBe(true));
  it('lanza con velocidad > 800 px/s aunque el arrastre sea corto', () => expect(shouldToss(30, 0, 900, 0)).toBe(true));
  it('vuelve a la pila si fue corto y lento', () => expect(shouldToss(60, 40, 200, 100)).toBe(false));
});
