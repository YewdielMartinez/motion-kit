import { useState } from 'react';
import { RangeCalendar } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

type Range = { start: Date; end: Date } | null;
const days = (range: Range) => (range ? Math.round((range.end.getTime() - range.start.getTime()) / 86400000) + 1 : 0);

export default function Demo() {
  const [range, setRange] = useState<Range>(null);
  const count = days(range);
  return (
    <div className="ui-demo">
      <article className="ui-card" style={{ justifyItems: 'start' }}>
        <h3>Vacaciones</h3>
        <RangeCalendar value={range} onChange={setRange} unavailable={(day) => day.getDay() === 0} />
        <div className="ui-row">
          <p className="ui-out" aria-live="polite">
            {count ? `${count} ${count === 1 ? 'día' : 'días'} (sin domingos)` : 'Elige dos días'}
          </p>
          <button type="button" className="ui-pill" disabled={!range} onClick={() => setRange(null)}>
            Borrar
          </button>
        </div>
      </article>
    </div>
  );
}
