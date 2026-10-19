import { useRef } from 'react';
import { useRotator } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const rotator = useRotator(ref);
  return <div className="demo-stack collection-stage">
    <p className="collection-kicker">DOUSAN · PALABRAS QUE SE QUEDAN</p>
    <div className="mk-rotator collection-quotes" ref={ref}>
      {['El detalle más pequeño puede cambiarlo todo.', 'Un sistema claro deja espacio para jugar.', 'Se siente tan bien como se ve.'].map((quote, index) =>
        <blockquote key={quote} hidden={index !== 0}><p>“{quote}”</p><footer>0{index + 1} — Equipo de diseño</footer></blockquote>)}
    </div>
    <div className="row"><button className="mk-button" onClick={() => rotator.current?.previous()}>← Anterior</button><button className="mk-button" onClick={() => rotator.current?.next()}>Siguiente →</button></div>
    <p className="out">useRotator(ref) · 8 s · entrada .25 s</p>
  </div>;
}
