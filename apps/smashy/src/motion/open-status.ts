import type { Hours } from '../data/locales';

export interface Status {
  open: boolean;
  label: string;
}

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toMin = (hhmm: string) => {
  const [hh = 0, mm = 0] = hhmm.split(':').map(Number);
  return hh * 60 + mm;
};

const openLabel = (left: number, close: string): Status => ({
  open: true,
  label: left <= 60 ? `Abierto · cierra en ${left} min` : `Abierto · cierra ${close}`,
});

/** `day` 0 = domingo; `minutes` desde medianoche. Un cierre ≤ apertura cruza la medianoche. */
export function statusAt(day: number, minutes: number, week: (Hours | null)[]): Status {
  const yesterday = week[(day + 6) % 7];
  if (yesterday) {
    const o = toMin(yesterday.open);
    const c = toMin(yesterday.close);
    if (c <= o && minutes < c) return openLabel(c - minutes, yesterday.close);
  }
  const today = week[day];
  if (today) {
    const o = toMin(today.open);
    let c = toMin(today.close);
    if (c <= o) c += 1440;
    if (minutes >= o && minutes < c) return openLabel(c - minutes, today.close);
    if (minutes < o) return { open: false, label: `Cerrado · abre ${today.open}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const next = week[d];
    if (next) return { open: false, label: i === 1 ? `Cerrado · abre mañana ${next.open}` : `Cerrado · abre el ${DAYS[d]} ${next.open}` };
  }
  return { open: false, label: 'Cerrado' };
}

export function nowIn(timeZone: string, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0';
  return { day: WEEKDAYS.indexOf(get('weekday')), minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}
