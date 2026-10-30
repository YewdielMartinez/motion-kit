import { useMemo, useRef, useState } from 'react';
import { VirtualList, type VirtualListHandle } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

type Contact = { id: string; name: string; city: string; bio?: string };

const FIRST = ['Ana', 'Luis', 'Sofía', 'Tomás', 'Elena', 'Diego', 'María', 'Jorge', 'Lucía', 'Raúl', 'Carmen', 'Pablo'];
const LAST = ['Gómez', 'Peña', 'Ruiz', 'Ibáñez', 'Castro', 'Mora', 'Ibarra', 'Salas', 'Paredes', 'Ochoa'];
const CITIES = ['Monterrey', 'Guadalajara', 'CDMX', 'Puebla', 'Mérida', 'Querétaro', 'León'];

/** A page of 60 contacts, as an API would hand them over (some with a longer bio: rows of different heights). */
const page = (n: number): Contact[] =>
  Array.from({ length: 60 }, (_, i) => {
    const k = n * 60 + i;
    return {
      id: `c${k}`,
      name: `${FIRST[k % FIRST.length]} ${LAST[(k * 3) % LAST.length]}`,
      city: CITIES[(k * 5) % CITIES.length]!,
      bio: k % 4 === 0 ? 'Diseña interfaces y escribe sobre accesibilidad, color y movimiento en productos digitales.' : undefined,
    };
  });

export default function Demo() {
  const list = useRef<VirtualListHandle>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [chosen, setChosen] = useState<(string | number)[]>([]);
  const [query, setQuery] = useState('');
  const pages = useRef(0);
  const shown = useMemo(() => (query ? contacts.filter((c) => `${c.name} ${c.city}`.toLowerCase().includes(query.toLowerCase())) : contacts), [contacts, query]);
  // The page goes into state (items); resolving with nothing says so, with [] that there are no more.
  const more = () =>
    new Promise<Contact[] | void>((resolve) =>
      setTimeout(() => {
        if (query || pages.current >= 8) return resolve([]);
        const next = page(pages.current++);
        setContacts((all) => [...all, ...next]);
        resolve();
      }, 500),
    );
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Contactos</h3>
          <p className="ui-meta">Llegan por páginas al bajar. Algunas filas son más altas: se miden al aparecer. Elige varios con clic o con Espacio.</p>
        </div>
        <div className="ui-split" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'end' }}>
          <label className="mk-field">
            <span className="mk-field__label">Filtrar</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre o ciudad…" />
          </label>
          <button type="button" className="ui-pill" disabled={!shown.length} onClick={() => list.current?.scrollToIndex(shown.length - 1)}>
            Ir al final
          </button>
        </div>
        <VirtualList
          ref={list}
          items={shown}
          estimatedHeight={60}
          selectable="multiple"
          selected={chosen}
          onSelect={setChosen}
          label="Contactos"
          emptyLabel={query ? 'Nadie coincide' : 'Sin contactos'}
          itemText={(contact) => contact.name}
          onEndReached={more}
          style={{ ['--mk-vl-height' as string]: '22rem' }}
          renderItem={(contact) => (
            <div style={{ display: 'grid', gap: '0.15rem', minWidth: 0 }}>
              <strong style={{ fontWeight: 500 }}>{contact.name}</strong>
              <span style={{ color: 'var(--mk-muted)', fontSize: '0.8125rem' }}>{contact.city}</span>
              {contact.bio ? <span style={{ fontSize: '0.8125rem' }}>{contact.bio}</span> : null}
            </div>
          )}
        />
        <p className="ui-out" aria-live="polite">
          {chosen.length ? `${chosen.length} elegidos de ${contacts.length}` : `${contacts.length} contactos cargados`}
        </p>
      </article>
    </div>
  );
}
