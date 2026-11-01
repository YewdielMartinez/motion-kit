import { useId, useRef, useState } from 'react';
import { StickyHeader } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import './demo.css';

const sections = [
  { title: 'Últimos archivos', rows: ['Notas del viernes', 'Una idea nueva'], icon: '↗' },
  { title: 'En equipo', rows: ['Proyecto compartido', 'Referencias de Ana'], icon: '◎' },
  { title: 'Para después', rows: ['Lecturas pendientes', 'Pequeñas mejoras'], icon: '＋' },
];
export default function Demo() {
  const id = `sticky-${useId().replace(/:/g, '')}`;
  const scroller = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState('Desplázate dentro del panel. Tu espacio siempre queda a mano.');
  return <article className="surface-demo sticky-demo">
    <header><p className="surface-demo__eyebrow">Más contenido, menos ruido</p><h3>Una cabecera que acompaña</h3></header>
    <div className="surface-demo__controls">
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); scroller.current?.scrollTo({ top: 220, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}>Explorar ↓</button>
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); scroller.current?.scrollTo({ top: 0, behavior: 'auto' }); }}>Al inicio</button>
    </div>
    <div id={id} ref={scroller} className="surface-demo__scroller sticky-demo__scroller" tabIndex={0} role="region" aria-label="Archivos del espacio">
      <StickyHeader scroller={`#${id}`} range={96}>
        <div><h3 data-mk-sticky-title="">Mi espacio</h3><p data-mk-sticky-subtitle="">Todo lo que estás creando.</p></div>
        <button type="button" className="surface-demo__button" onClick={() => setMessage('Borrador creado en esta demostración.')}>+ Nuevo</button>
      </StickyHeader>
      {sections.map((section) => <section className="sticky-demo__section" key={section.title}><h4>{section.title}</h4>{section.rows.map((row) => <div className="sticky-demo__row" key={row}><span aria-hidden="true">{section.icon}</span><span><strong>{row}</strong><small>Actualizado hoy · Espacio personal</small></span></div>)}</section>)}
    </div>
    <p className="surface-demo__hint" role="status">{message}</p>
  </article>;
}
