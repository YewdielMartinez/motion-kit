import { useId, useMemo, useRef } from 'react';
import { ScrollPreviewDock } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import { chapters, cover } from './data';
import './demo.css';

export default function Demo() {
  const id = `dock-${useId().replace(/:/g, '')}`;
  const scroller = useRef<HTMLDivElement>(null);
  const items = useMemo(() => chapters.map((part, index) => ({ id: `${id}-${part.key}`, label: part.label, description: part.description, thumbnail: cover(index) })), [id]);
  return <article className="surface-demo preview-dock-demo">
    <header><p className="surface-demo__eyebrow">Un mapa, siempre a mano</p><h3>Recorre la historia</h3></header>
    <div id={id} className="surface-demo__scroller preview-dock-demo__scroller" ref={scroller} role="region" aria-label="Historia desplazable" tabIndex={0}>
      {chapters.map((part, index) => <section className="preview-dock-demo__section" key={part.key} id={`${id}-${part.key}`}>
        <div><strong>{part.label}</strong><p>{part.text}</p></div><img src={cover(index)} alt="" />
      </section>)}
    </div>
    <ScrollPreviewDock items={items} scroller={`#${id}`} offset={10} />
    <div className="surface-demo__controls"><button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); scroller.current?.scrollTo({ top: 0, behavior: 'auto' }); }}>Volver al inicio</button><p className="surface-demo__hint">Desliza el panel o elige una miniatura.</p></div>
  </article>;
}
