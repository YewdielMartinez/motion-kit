import { describe, expect, it } from 'vitest';
import { TITLE_WORDS, titleFor } from './title-cycle';

describe('titleFor', () => {
  it('rota las cinco palabras', () => {
    expect(TITLE_WORDS).toHaveLength(5);
    expect(titleFor('Carta', 0)).toBe('Carta | Chisporroteando');
    expect(titleFor('Carta', 1)).toBe('Carta | A la plancha');
    expect(titleFor('Inicio', 5)).toBe('Inicio | Chisporroteando');
  });
});
