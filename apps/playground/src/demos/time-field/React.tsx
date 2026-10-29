import { useState } from 'react';
import { TimeField } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const QUICK = ['09:00', '13:30', '18:45'];

export default function Demo() {
  const [time, setTime] = useState<string | null>('09:00');
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <h3>Salida del tren</h3>
        <TimeField value={time} onChange={setTime} locale="es" label="Hora de salida" />
        <div className="ui-row">
          {QUICK.map((value) => (
            <button key={value} type="button" className="ui-pill" aria-pressed={time === value} onClick={() => setTime(value)}>
              {value}
            </button>
          ))}
        </div>
        <p className="ui-out" aria-live="polite">{time ? `Sale a las ${time}` : 'Sin hora'}</p>
      </article>
    </div>
  );
}
