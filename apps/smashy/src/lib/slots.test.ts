import { describe, expect, it } from 'vitest';
import { seatingSlots } from './slots';

describe('seatingSlots', () => {
  it('cada 30 min desde la apertura hasta una hora antes del cierre', () => {
    expect(seatingSlots({ open: '13:00', close: '15:30' })).toEqual(['13:00', '13:30', '14:00', '14:30']);
  });
  it('un cierre pasada la medianoche cuenta como el mismo día', () => {
    expect(seatingSlots({ open: '22:00', close: '01:00' })).toEqual(['22:00', '22:30', '23:00', '23:30', '00:00']);
  });
  it('día cerrado sin horarios', () => {
    expect(seatingSlots(null)).toEqual([]);
  });
  it('quita los horarios que ya pasaron (con margen de 30 min)', () => {
    expect(seatingSlots({ open: '13:00', close: '16:00' }, { after: 13 * 60 + 40 })).toEqual(['14:30', '15:00']);
  });
});
