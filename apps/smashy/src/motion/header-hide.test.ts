import { describe, expect, it } from 'vitest';
import { headerAction } from './header-hide';

describe('headerAction (umbral de CRAV: 6 px)', () => {
  it('siempre visible cerca del inicio', () => expect(headerAction(40, 5)).toBe('show'));
  it('se oculta al bajar más de 6 px', () => expect(headerAction(7, 400)).toBe('hide'));
  it('vuelve al subir más de 6 px', () => expect(headerAction(-7, 400)).toBe('show'));
  it('ignora movimientos pequeños', () => expect(headerAction(3, 400)).toBeNull());
});
