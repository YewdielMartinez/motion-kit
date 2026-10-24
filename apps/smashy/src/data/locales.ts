export interface Hours {
  open: string;
  close: string;
}

export interface Local {
  id: string;
  name: string;
  address: string;
  /** Índice 0 = domingo. null = cerrado. */
  week: (Hours | null)[];
}

export const TIMEZONE = 'America/Mexico_City';

const h = (open: string, close: string): Hours => ({ open, close });

export const LOCALES: Local[] = [
  { id: 'roma', name: 'Roma Norte', address: 'Col. Roma Norte, CDMX', week: [h('13:00', '22:00'), null, h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '01:00'), h('13:00', '01:00')] },
  { id: 'condesa', name: 'Condesa', address: 'Col. Condesa, CDMX', week: [h('12:00', '22:00'), h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '23:00'), h('13:00', '02:00'), h('13:00', '02:00')] },
  { id: 'centro', name: 'Centro', address: 'Centro Histórico, CDMX', week: [h('12:00', '20:00'), h('12:00', '22:00'), h('12:00', '22:00'), h('12:00', '22:00'), h('12:00', '22:00'), h('12:00', '22:00'), h('12:00', '22:00')] },
];
