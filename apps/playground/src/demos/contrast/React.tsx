import { useRef } from 'react';
import { useContrast } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  useContrast(ref);
  return (
    <div className="demo-stack">
      <header className="contrast-head" ref={ref}>
        React · misma página
      </header>
      <p className="out">Las dos cabeceras observan las mismas secciones de la columna vanilla.</p>
    </div>
  );
}
