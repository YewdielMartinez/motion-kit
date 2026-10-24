import { useRef, useState } from 'react';
import { useWeightHover } from '@yewdiel21/motion-kit/react';
import '../_shared/dovv-demo.css';

export default function Demo() {
  const ref = useRef<HTMLHeadingElement>(null);
  const [near, setNear] = useState(200);
  useWeightHover(ref, { rest: 900, near, radius: 400 }, [near]);
  return (
    <section className="dovv-stage">
      <h2 ref={ref} className="dovv-wordmark mk-weight-hover">Hacemos sitios<br />que se mueven</h2>
      <label className="dovv-range">
        <span>Peso cerca del puntero: {near}</span>
        <input type="range" min={100} max={900} step={50} value={near} onChange={(event) => setNear(Number(event.target.value))} />
      </label>
      <p className="dovv-lead">useWeightHover(ref, {'{'} rest, near, radius {'}'}) · la copia accesible conserva el texto completo.</p>
    </section>
  );
}
