import { useRef } from 'react';
import { useSnapStrip } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const strip = useSnapStrip(ref, { autoplay: false });
  return (
    <div className="demo-stack">
      <div className="mk-snap-strip strip-demo" ref={ref} aria-label="Tarjetas">
        {['Uno', 'Dos', 'Tres', 'Cuatro'].map((name, i) => (
          <article key={name} className={`strip-card c${i + 1}`}>
            <span className="strip-n">0{i + 1}</span>
            <span>{name}</span>
          </article>
        ))}
      </div>
      <div className="row">
        <button type="button" className="mk-button" onClick={() => strip.current?.previous()}>
          previous()
        </button>
        <button type="button" className="mk-button mk-button--primary" onClick={() => strip.current?.next()}>
          next()
        </button>
      </div>
    </div>
  );
}
