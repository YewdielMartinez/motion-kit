import { describe, expect, it } from 'vitest';
import { nowIn, statusAt } from './open-status';
import type { Hours } from '../data/locales';

const h = (open: string, close: string): Hours => ({ open, close });
// dom, lun (cerrado), mar–jue 13–23, vie–sáb 13–01
const week = [h('13:00', '22:00'), null, h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '01:00'), h('13:00', '01:00')];
const at = (hh: number, mm = 0) => hh * 60 + mm;

describe('statusAt', () => {
  it('abierto con más de una hora por delante', () => {
    expect(statusAt(2, at(15), week)).toEqual({ open: true, label: 'Abierto · cierra 23:00' });
  });
  it('avisa los minutos cuando queda una hora o menos', () => {
    expect(statusAt(2, at(22, 20), week)).toEqual({ open: true, label: 'Abierto · cierra en 40 min' });
  });
  it('antes de abrir hoy', () => {
    expect(statusAt(2, at(10), week)).toEqual({ open: false, label: 'Cerrado · abre 13:00' });
  });
  it('después de cerrar abre mañana', () => {
    expect(statusAt(2, at(23, 30), week)).toEqual({ open: false, label: 'Cerrado · abre mañana 13:00' });
  });
  it('el horario del viernes sigue abierto pasada la medianoche del sábado', () => {
    expect(statusAt(6, at(0, 30), week)).toEqual({ open: true, label: 'Abierto · cierra en 30 min' });
  });
  it('el domingo por la noche salta el lunes cerrado', () => {
    expect(statusAt(0, at(22, 30), week)).toEqual({ open: false, label: 'Cerrado · abre el martes 13:00' });
  });
});

describe('nowIn', () => {
  it('devuelve día y minutos en la zona pedida', () => {
    // 2026-10-19 es lunes; 18:05 UTC = 12:05 en Ciudad de México (UTC−6)
    expect(nowIn('America/Mexico_City', new Date('2026-10-19T18:05:00Z'))).toEqual({ day: 1, minutes: 12 * 60 + 5 });
  });
});
