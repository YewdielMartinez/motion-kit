import { useState } from 'react';
import { DateRangePicker } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

type Range = { start: Date; end: Date } | null;
const short = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' });

export default function Demo() {
  const [range, setRange] = useState<Range>(null);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <h3>Periodo del informe</h3>
        <DateRangePicker value={range} onChange={setRange} locale="es" label="Periodo del informe" />
        <p className="ui-out" aria-live="polite">
          {range ? `Del ${short.format(range.start)} al ${short.format(range.end)}` : 'Sin periodo'}
        </p>
        <p className="ui-hint">Escribe un fin anterior al inicio para ver el error.</p>
      </article>
    </div>
  );
}
