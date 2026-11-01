import { useRef, useState } from 'react';
import { ScrollIsland } from '@yewdiel21/motion-kit/react';
import { islandSections } from './island-sections';
import './new-demos.css';
import './commerce-demo.css';

export default function ScrollShowcase() {
  const region = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState<string | null>(islandSections[0].title);
  const move = (position: 'start' | 'next' | 'end') => {
    const scroller = region.current?.querySelector<HTMLElement>('[data-demo-scroll-region]'); if (!scroller) return;
    scroller.scrollTo({ top: position === 'start' ? 0 : position === 'end' ? scroller.scrollHeight : scroller.scrollTop + 250, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return <article className="mk-showcase island-demo" ref={region}>
    <header><p className="mk-showcase__eyebrow">Una guía que te acompaña</p><h3>Encuentra tu lugar</h3></header>
    <div className="mk-showcase__tabs" aria-label="Desplazar la demo"><button onClick={() => move('start')}>Inicio</button><button onClick={() => move('next')}>Avanzar ↓</button><button onClick={() => move('end')}>Final</button></div>
    <ScrollIsland className="island-demo__scroller" data-demo-scroll-region persistent sections="[data-demo-island-heading]" onSection={setSection} role="region" aria-label="Guía de diseño desplazable" tabIndex={0}>
      {islandSections.map((part, index) => <section className="island-demo__section" key={part.title}><span className="island-demo__number">0{index + 1} / 04</span><h3 data-demo-island-heading>{part.title}</h3><p>{part.text}</p><div className="island-demo__swatches" aria-hidden="true"><i /><i /><i /><i /></div></section>)}
    </ScrollIsland>
    <p className="mk-showcase__hint">Desplázate dentro del panel. Acerca el puntero a su borde derecho y arrastra la píldora; en móvil, desliza el contenido.</p>
    <p className="mk-showcase__hint" role="status">Leyendo: {section ?? islandSections[0].title}</p>
  </article>;
}
