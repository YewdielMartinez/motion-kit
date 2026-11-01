import { useRef, useState } from 'react';
import { BentoGrid } from '@yewdiel21/motion-kit/react';
import { press, type BentoGridInstance } from '@yewdiel21/motion-kit';
import './demo.css';

const initial = [
  { id: 'week', category: 'actividad', label: 'Esta semana', title: 'Un buen ritmo', value: '24', span: 2 },
  { id: 'notes', category: 'archivos', label: 'Notas', title: 'Ideas sueltas', value: '08', span: 1 },
  { id: 'team', category: 'actividad', label: 'Equipo', title: 'Trabajo en común', value: '05', span: 1 },
  { id: 'project', category: 'archivos', label: 'Proyecto', title: 'Lo que viene', value: '↗', span: 2 },
];
export default function Demo() {
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<string | null>(null);
  const serial = useRef(0);
  const grid = useRef<BentoGridInstance | null>(null);
  return <article className="surface-demo bento-demo">
    <header><p className="surface-demo__eyebrow">Cada pieza encuentra su sitio</p><h3>Tu espacio, a tu manera</h3></header>
    <div className="surface-demo__controls">
      {[['Todo', null], ['Archivos', 'archivos'], ['Actividad', 'actividad']].map(([label, value]) => <button key={label} className="surface-demo__button" type="button" aria-pressed={filter === value} onClick={(event) => { press(event.currentTarget); setFilter(value); }}>{label}</button>)}
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); setItems((current) => [...current].reverse()); }}>Reordenar</button>
      <button type="button" className="surface-demo__button" disabled={items.length >= 6} onClick={(event) => { press(event.currentTarget); const next = ++serial.current; setItems((current) => [...current, { id: `new-${next}`, category: 'archivos', label: 'Nuevo', title: `Borrador ${next}`, value: '＋', span: 1 }]); }}>+ Añadir</button>
    </div>
    <BentoGrid instanceRef={grid} filter={filter} columns={3} gap={10} aria-label="Resumen del espacio">
      {items.map((item) => <article key={item.id} data-mk-bento-item={item.id} data-mk-category={item.category} data-mk-col-span={item.span}>
        <span className="bento-demo__item-label">{item.label}</span>
        <strong className="bento-demo__number">{item.value}</strong>
        <span className="bento-demo__item-title">{item.title}</span>
      </article>)}
    </BentoGrid>
    <p className="surface-demo__hint">Filtra, añade una tarjeta o cambia el orden. El espacio se adapta contigo.</p>
  </article>;
}
