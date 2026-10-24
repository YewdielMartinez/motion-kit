import { useState } from 'react';
import { SlotPicker } from '@yewdiel21/motion-kit/react';

// A fake API: fewer times on Saturdays, none on Sundays, 400 ms of latency.
const loadSlots = (day: Date) =>
  new Promise<string[]>((resolve) =>
    setTimeout(() => {
      const weekday = day.getDay();
      if (weekday === 0) resolve([]);
      else if (weekday === 6) resolve(['10:00', '11:00', '12:30']);
      else resolve(['08:30', '09:30', '11:00', '12:00', '15:30', '16:30', '18:00'].filter((_, i) => (i + day.getDate()) % 4 !== 0));
    }, 400),
  );

export default function Demo() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div style={{ display: 'grid', gap: '1rem', maxWidth: 880, margin: '0 auto' }}>
      <SlotPicker
        name="cita"
        min={new Date()}
        slots={loadSlots}
        onChange={(v) => setValue(v.value)}
        actions={<button type="button" className="mk-button" disabled={!value}>Agendar</button>}
      />
      <p className="demo-label" aria-live="polite">{value ? `Elegido: ${value}` : 'Horarios cargados con una promesa (400 ms).'}</p>
    </div>
  );
}
