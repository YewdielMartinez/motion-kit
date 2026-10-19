import { useRef, useState } from 'react';
import { useDockPill } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  useDockPill(ref, { onSelect: setIndex });
  return <div className="demo-stack collection-stage">
    <p className="collection-kicker">DOUSAN · SIGUE EL MOMENTO</p>
    <h2 className="collection-title">Siempre<br />en su sitio.</h2>
    <nav className="mk-dock-pill" ref={ref} aria-label="Secciones de ejemplo">
      {['Inicio', 'Trabajo', 'Sobre mí'].map((label) => <button key={label} data-mk-dock-item="">{label}</button>)}
    </nav>
    <p className="out" aria-live="polite">Seleccionado: {['Inicio', 'Trabajo', 'Sobre mí'][index]}</p>
  </div>;
}
