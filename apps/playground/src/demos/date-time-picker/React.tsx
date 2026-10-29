import { useState } from 'react';
import { DateTimePicker } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const say = new Intl.DateTimeFormat('es', { dateStyle: 'full', timeStyle: 'short' });

export default function Demo() {
  const [when, setWhen] = useState<Date | null>(() => {
    const next = new Date();
    next.setDate(next.getDate() + 1);
    next.setHours(9, 0, 0, 0);
    return next;
  });
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Publicación programada</h3>
          <p className="ui-meta">En 12 horas, con a. m./p. m.</p>
        </div>
        <DateTimePicker value={when} onChange={setWhen} hourCycle={12} minuteStep={5} label="Publicar el" />
        <p className="ui-out" aria-live="polite">{when ? `Se publica el ${say.format(when)}` : 'Sin fecha'}</p>
      </article>
    </div>
  );
}
