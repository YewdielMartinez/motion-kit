import type { CalendarEvent } from '@yewdiel21/motion-kit';

const NAMES = ['Ana', 'Luis', 'Sofía', 'Marco', 'Eva', 'Diego', 'Lucía', 'Pablo', 'Irene', 'Tomás'];
const pad = (n: number) => String(n).padStart(2, '0');

/** Fictional appointments around today, so the demo never looks empty. */
export function demoEvents(now = new Date()): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  let id = 1;
  for (let offset = -12; offset <= 20; offset += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    if (day.getDay() === 0 || (offset * 7) % 3 === 1) continue;
    const count = 1 + ((offset + 30) % 3) + (offset === 0 ? 2 : 0);
    for (let i = 0; i < count; i += 1) {
      const hour = 9 + ((i * 3 + offset + 30) % 9);
      const key = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
      events.push({
        id: id++,
        title: NAMES[(id * 7) % NAMES.length],
        start: `${key}T${pad(hour)}:${i % 2 ? '30' : '00'}`,
        status: offset < 0 ? 'done' : offset === 3 && i === 0 ? 'cancelled' : 'pending',
      });
    }
  }
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
  const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  events.push({ id: id++, title: 'Congreso', start: key(start), end: key(end), allDay: true, color: '#c084fc' });
  return events;
}
