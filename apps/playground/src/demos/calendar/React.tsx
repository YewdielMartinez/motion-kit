import { useMemo, useState } from 'react';
import { Calendar } from '@yewdiel21/motion-kit/react';
import { demoEvents } from './events';

export default function Demo() {
  const events = useMemo(() => demoEvents(), []);
  const [message, setMessage] = useState('Vista de semana, eventos con estado y color propio.');
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <Calendar
        view="week"
        events={events}
        onSelect={(date) => setMessage(`Día: ${date.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}`)}
        onEventClick={(event) => setMessage(`Cita: ${event.title} · ${String(event.start).replace('T', ' ')}`)}
      />
      <p className="demo-label" aria-live="polite">{message}</p>
    </div>
  );
}
