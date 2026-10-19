import { useRef } from 'react';
import { useReveal } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const reveal = useReveal(ref, { speed: 'slow' });
  return (
    <div className="demo-stack">
      <div ref={ref} className="reveal-card">
        <strong>Hora</strong>
        <span className="muted">La onda sale del botón, a velocidad slow.</span>
      </div>
      <button type="button" className="mk-button" onClick={(event) => reveal.current?.play(event.currentTarget)}>
        Revelar desde aquí
      </button>
    </div>
  );
}
