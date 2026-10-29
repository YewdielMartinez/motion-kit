import { useState } from 'react';
import { StatCard } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const PERIODS = {
  Semana: { sessions: 312, previous: 288, series: [38, 41, 45, 40, 52, 47, 49], tickets: 18, ticketsBefore: 24 },
  Mes: { sessions: 1284, previous: 1350, series: [290, 310, 330, 300, 315, 289], tickets: 64, ticketsBefore: 58 },
  Año: { sessions: 15210, previous: 12980, series: [980, 1100, 1180, 1240, 1300, 1284], tickets: 702, ticketsBefore: 840 },
} as const;

export default function Demo() {
  const [period, setPeriod] = useState<keyof typeof PERIODS>('Semana');
  const data = PERIODS[period];
  return (
    <div className="ui-demo">
      <div className="ui-row">
        {(Object.keys(PERIODS) as Array<keyof typeof PERIODS>).map((name) => (
          <button key={name} type="button" className="ui-pill" aria-pressed={period === name} onClick={() => setPeriod(name)}>
            {name}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))', gap: '0.75rem' }}>
        <StatCard label="Sesiones" value={data.sessions} previous={data.previous} series={[...data.series]} comparison={`vs. ${period.toLowerCase()} anterior`} />
        <StatCard label="Tickets abiertos" value={data.tickets} previous={data.ticketsBefore} positive="down" comparison={`vs. ${period.toLowerCase()} anterior`} />
      </div>
    </div>
  );
}
