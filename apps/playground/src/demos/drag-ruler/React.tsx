import { useRef, useState } from 'react';
import { useDragRuler } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(8);
  const ruler = useDragRuler(ref, { value: 8, onChange: setValue });
  return <div className="demo-stack collection-stage">
    <p className="collection-kicker">DOUSAN · EL TIEMPO DEJA MARCAS</p>
    <h2 className="collection-title"><output>{value}</output><br /><span className="muted">años creando.</span></h2>
    <div className="mk-drag-ruler" ref={ref} aria-label="Años de experiencia" />
    <button className="mk-button" onClick={() => ruler.current?.set(8)}>Volver a 8</button>
  </div>;
}
