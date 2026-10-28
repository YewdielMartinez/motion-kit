import { useEffect, useRef, useState } from 'react';
import { Progress } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

type Phase = 'idle' | 'uploading' | 'processing' | 'done';

export default function Demo() {
  const [value, setValue] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [goal, setGoal] = useState(48);
  const timer = useRef<number | undefined>(undefined);
  const stop = () => window.clearInterval(timer.current);
  useEffect(() => stop, []);

  const start = () => {
    stop();
    setValue(0);
    setPhase('uploading');
    timer.current = window.setInterval(() => {
      setValue((current) => {
        const next = Math.min(100, current + 5 + Math.random() * 10);
        if (next >= 100) {
          stop();
          setPhase('done');
        }
        return Math.round(next);
      });
    }, 240);
  };

  const status = phase === 'uploading' ? `Subiendo… ${value} %` : phase === 'processing' ? 'Optimizando imágenes…' : phase === 'done' ? 'Publicado ✓' : 'Borrador · 18 imágenes';
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div className="ui-split">
          <span className="ui-file" aria-hidden="true">
            IMG
          </span>
          <div>
            <h3>Galería de otoño</h3>
            <p className="ui-meta">{status}</p>
          </div>
        </div>
        <Progress value={phase === 'processing' ? null : value} label="Publicación de la galería" showValue formatValue={(n) => `${n} %`} />
        <div className="ui-row">
          <button type="button" className="mk-button" onClick={start}>
            Publicar
          </button>
          <button
            type="button"
            className="mk-button mk-button--tonal"
            onClick={() => {
              stop();
              setPhase('processing');
            }}
          >
            Optimizar
          </button>
          <button
            type="button"
            className="mk-button mk-button--text"
            onClick={() => {
              stop();
              setValue(0);
              setPhase('idle');
            }}
          >
            Reiniciar
          </button>
        </div>
        <p className="mk-sr-only" role="status">
          {phase === 'done' ? 'Galería publicada' : ''}
        </p>
      </article>
      <article className="ui-card ui-split">
        <Progress variant="ring" value={goal} max={60} label="Horas de estudio de la semana" showValue formatValue={(n) => `${n} h`} style={{ ['--mk-progress-size' as string]: '5.5rem' }} />
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          <div>
            <h3>Horas de estudio</h3>
            <p className="ui-meta">
              {goal} de 60 h · {Math.round((goal / 60) * 100)} %
            </p>
          </div>
          <div className="ui-row">
            <button type="button" className="mk-button mk-button--tonal mk-button--sm" aria-label="Seis horas menos" onClick={() => setGoal((g) => Math.max(0, g - 6))}>
              −6 h
            </button>
            <button type="button" className="mk-button mk-button--tonal mk-button--sm" aria-label="Seis horas más" onClick={() => setGoal((g) => Math.min(60, g + 6))}>
              +6 h
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
