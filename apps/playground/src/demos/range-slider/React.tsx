import { useState } from 'react';
import { RangeSlider } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const HOURS = (n: number) => `${String(Math.floor(n)).padStart(2, '0')}:${n % 1 ? '30' : '00'}`;

export default function Demo() {
  const [hours, setHours] = useState<[number, number]>([9, 17.5]);
  const [committed, setCommitted] = useState<[number, number]>([9, 17.5]);
  const [zoom, setZoom] = useState(100);
  return (
    <div className="ui-demo">
      <article className="ui-card ui-form">
        <div>
          <h3>Horario de atención</h3>
          <p className="ui-meta">Intervalo controlado por React · pasos de media hora</p>
        </div>
        <RangeSlider min={6} max={22} step={0.5} value={hours} onInput={(value) => setHours(value as [number, number])} onChange={(value) => setCommitted(value as [number, number])} label="Horario" formatValue={HOURS} />
        <div className="ui-row">
          {[
            ['Mañanas', [8, 14]],
            ['Tardes', [14, 21]],
            ['Jornada', [9, 17.5]],
          ].map(([name, range]) => (
            <button
              key={name as string}
              type="button"
              className="ui-pill"
              aria-pressed={hours[0] === (range as number[])[0] && hours[1] === (range as number[])[1]}
              onClick={() => {
                setHours(range as [number, number]);
                setCommitted(range as [number, number]);
              }}
            >
              {name as string}
            </button>
          ))}
        </div>
        <p className="ui-out" aria-live="polite">
          Guardado: {HOURS(committed[0])} – {HOURS(committed[1])} ({committed[1] - committed[0]} h)
        </p>
      </article>
      <article className="ui-card ui-form">
        <div>
          <h3>Zoom de la vista previa</h3>
          <p className="ui-meta">Valor simple no controlado: conserva lo que arrastras</p>
        </div>
        <RangeSlider min={50} max={200} step={10} defaultValue={100} label="Zoom" formatValue={(n) => `${n} %`} onInput={(value) => setZoom(value as number)} />
        <div style={{ display: 'grid', placeItems: 'center', height: '7rem', overflow: 'hidden', borderRadius: 24, background: 'var(--mk-surface-3)' }} aria-hidden="true">
          <span style={{ fontSize: `${(zoom / 100) * 2}rem`, letterSpacing: '-0.03em', transition: 'font-size .15s ease-out' }}>Aa</span>
        </div>
      </article>
    </div>
  );
}
