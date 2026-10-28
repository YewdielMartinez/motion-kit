import type { Hours } from '../data/locales';

const toMin = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const toHHMM = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/**
 * Horarios de reserva: cada `step` min desde la apertura hasta `lastSeating` min antes del cierre.
 * Con `after` (minutos de hoy) solo quedan los que empiezan al menos 30 min después.
 */
export function seatingSlots(hours: Hours | null, { step = 30, lastSeating = 60, after }: { step?: number; lastSeating?: number; after?: number } = {}): string[] {
  if (!hours) return [];
  const open = toMin(hours.open);
  let close = toMin(hours.close);
  if (close <= open) close += 1440;
  const out: string[] = [];
  for (let t = open; t <= close - lastSeating; t += step) {
    if (after !== undefined && t < after + 30) continue;
    out.push(toHHMM(t));
  }
  return out;
}
