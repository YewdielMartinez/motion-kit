import { useRef } from 'react';
import { useRepelBento } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const bento = useRepelBento(ref);
  return <div className="demo-stack">
    <p className="collection-kicker">DOUSAN · UN POCO DE ESPACIO</p>
    <div className="mk-repel-bento collection-bento" ref={ref}>
      {[['lime', 'Ideas que respiran.', '✳'], ['lilac', 'Todo conecta.', '◉'], ['peach', 'Jugar. Probar. Repetir.', '↗'], ['ink', 'Un pequeño empujón.', '✦']].map(([tone, title, symbol], index) =>
        <article key={tone} className={`collection-tile tile-${tone}`}><span>0{index + 1} / EXPLORA</span><h3>{title}</h3><span className="tile-symbol" aria-hidden="true">{symbol}</span></article>)}
    </div>
    <button className="mk-button" onClick={() => bento.current?.play()}>Repetir entrada</button>
  </div>;
}
