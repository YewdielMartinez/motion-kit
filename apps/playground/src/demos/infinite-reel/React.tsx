import { useRef } from 'react';
import { useInfiniteReel } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const reel = useInfiniteReel(ref);
  return <div className="demo-stack">
    <p className="collection-kicker">SIENA · ARCHIVO EN MOVIMIENTO</p>
    <div className="mk-infinite-reel collection-reel" ref={ref} aria-label="Reel de películas: arrastra o usa las flechas">
      <div data-mk-reel-track="">{['La distancia', 'Día cero', 'Niebla', 'Un lugar'].map((title, index) =>
        <article key={title} className={`collection-poster poster-${index}`}><span>0{index + 1} / FILM</span><h3>{title}</h3><p>2026 · CORTOMETRAJE</p></article>)}
      </div>
    </div>
    <div className="row"><button className="mk-button" onClick={() => reel.current?.moveBy(-240)}>← Anterior</button><button className="mk-button" onClick={() => reel.current?.moveBy(240)}>Siguiente →</button></div>
  </div>;
}
