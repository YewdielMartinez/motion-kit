import { useId, useRef } from 'react';
import { useContrast } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  const id = useId();
  useContrast(ref, { sections: `[data-react-tone="${id}"]` });
  return (
    <div className="demo-stack">
      <header className="contrast-head" ref={ref}>
        React · contraste
      </header>
      <p className="out">Desplázate para ver cómo cambia la cabecera al pasar sobre cada sección.</p>
      <section className="tone-band" data-mk-tone="dark" data-react-tone={id}>Sección oscura</section>
      <section className="tone-band light" data-mk-tone="light" data-react-tone={id}>Sección clara</section>
      <section className="tone-band" data-mk-tone="dark" data-react-tone={id}>Otra oscura</section>
      <section className="tone-band light" data-mk-tone="light" data-react-tone={id}>Otra clara</section>
    </div>
  );
}
