import { describe, expect, it } from 'vitest';
import { LEAD_MESSAGE, WHATSAPP, waLink } from './contacto';

describe('waLink', () => {
  it('usa el número de México con código de país', () => {
    expect(WHATSAPP).toBe('526601300157');
  });

  it('codifica el mensaje prellenado', () => {
    expect(waLink()).toBe(`https://wa.me/526601300157?text=${encodeURIComponent(LEAD_MESSAGE)}`);
    expect(waLink('521', 'a b')).toBe('https://wa.me/521?text=a%20b');
  });
});
