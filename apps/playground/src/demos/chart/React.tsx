import { useMemo, useState } from 'react';
import { Chart } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const MONTHS = ['Agosto', 'Septiembre', 'Octubre'] as const;
type Month = (typeof MONTHS)[number];

/** Cumulative income for a month: real until "today", then the projection (null where there is no real data). */
function month(name: Month, goal: number) {
  const days = name === 'Septiembre' ? 30 : 31;
  const today = name === 'Octubre' ? 28 : days;
  const seed = MONTHS.indexOf(name) * 4 + 3;
  const labels = Array.from({ length: days }, (_, i) => `${i + 1} ${name.slice(0, 3).toLowerCase()}`);
  let total = 0;
  const real: Array<number | null> = [];
  const pace: number[] = [];
  for (let i = 0; i < days; i++) {
    const weekend = (i + seed) % 7 >= 5;
    total += weekend ? 0 : 90 + ((i * seed * 53) % 160);
    real.push(i < today ? total : null);
    pace.push(Math.round(((i + 1) / days) * goal));
  }
  // The projection starts at today's real total and adds the average day.
  const reached = real[today - 1]!;
  const daily = reached / today;
  const projection = labels.map((_, i) => (i >= today - 1 && today < days ? Math.round(reached + daily * (i - today + 1)) : null));
  return { labels, real, pace, projection, reached, today, days };
}

const money = new Intl.NumberFormat('es', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export default function Demo() {
  const [index, setIndex] = useState(2);
  const [goal, setGoal] = useState(4200);
  const [picked, setPicked] = useState<number | null>(null);
  const name = MONTHS[index]!;
  const data = useMemo(() => month(name, goal), [name, goal]);
  const series = [
    { name: 'Acumulado', values: data.real, color: 'var(--mk-text)' },
    { name: 'Ritmo de meta', values: data.pace, color: 'var(--mk-muted)', dash: '5 5' },
    ...(data.projection.some((value) => value !== null) ? [{ name: 'Proyección', values: data.projection, color: 'var(--mk-text)', dash: '1 6' }] : []),
  ];
  return (
    <div className="ui-demo">
      <article className="ui-card ui-metric">
        <header className="ui-metric__head">
          <div>
            <p className="ui-meta">Ingresos de {name.toLowerCase()}</p>
            <p className="ui-figure">{money.format(data.reached)}</p>
            <p className="ui-meta">
              {picked === null
                ? `Meta ${money.format(goal)} · ${Math.round((data.reached / goal) * 100)} %`
                : `${data.labels[picked]} · ${data.real[picked] === null ? `proyección ${money.format(data.projection[picked] ?? 0)}` : `acumulado ${money.format(data.real[picked]!)}`}`}
            </p>
          </div>
          <div className="ui-row">
            <button type="button" className="ui-pill ui-pill--icon" aria-label="Mes anterior" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
              ‹
            </button>
            <span className="ui-pill" aria-live="polite">
              {name} 2026
            </span>
            <button type="button" className="ui-pill ui-pill--icon" aria-label="Mes siguiente" disabled={index === MONTHS.length - 1} onClick={() => setIndex((i) => i + 1)}>
              ›
            </button>
          </div>
        </header>
        <div className="ui-row">
          <span className="ui-pill ui-pill--outline">
            {Math.min(data.today, 22)} de 22 días laborables
          </span>
          <button type="button" className="ui-pill" onClick={() => setGoal((g) => (g === 4200 ? 5200 : 4200))}>
            {goal === 4200 ? 'Subir meta' : 'Bajar meta'}
          </button>
        </div>
        <Chart type="line" labels={data.labels} series={series} formatValue={(n) => money.format(n)} label={`Ingresos acumulados de ${name}`} onSelect={setPicked} height={260} />
      </article>
    </div>
  );
}
