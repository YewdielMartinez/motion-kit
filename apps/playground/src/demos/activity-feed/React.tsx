import { useRef, useState, type FormEvent } from 'react';
import { ActivityFeed, type ActivityFeedHandle, type ActivityItem } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const RECENT: ActivityItem[] = [
  { id: 'r1', actor: 'Elena Castro', action: 'publicó', target: 'Notas de la versión 3.2', href: '#notas', time: ago(12), kind: 'create' },
  { id: 'r2', actor: 'Diego Mora', action: 'comentó en', target: 'Migración a la nueva API', href: '#api', time: ago(55), kind: 'comment', detail: 'Los endpoints viejos se apagan el 1 de diciembre.' },
  { id: 'r3', actor: { name: 'Luis Peña' }, action: 'cerró', target: '12 tareas del sprint', time: ago(60 * 4), kind: 'complete' },
];

/** Older pages, as an API would hand them over; the last one is empty. */
const PAGES: ActivityItem[][] = [
  [
    { id: 'o1', actor: 'Sofía Ruiz', action: 'subió', target: 'wireframes.fig', time: ago(60 * 30), kind: 'upload' },
    { id: 'o2', actor: 'Ana Gómez', action: 'editó', target: 'Calendario editorial', time: ago(60 * 33), kind: 'update' },
    { id: 'o3', actor: 'Tomás Ibáñez', action: 'eliminó', target: 'rama experimento-grid', time: ago(60 * 49), kind: 'delete' },
  ],
  [
    { id: 'o4', actor: 'María Ibarra', action: 'creó', target: 'Proyecto «Melon Mind»', time: ago(60 * 24 * 9), kind: 'create' },
    { id: 'o5', actor: 'Ana Gómez', action: 'invitó a', target: 'Elena Castro', time: ago(60 * 24 * 9 + 30), kind: 'mention' },
  ],
  [],
];

export default function Demo() {
  const feed = useRef<ActivityFeedHandle>(null);
  const page = useRef(0);
  const [draft, setDraft] = useState('');
  const loadOlder = () => new Promise<ActivityItem[]>((resolve) => setTimeout(() => resolve(PAGES[page.current++] ?? []), 700));
  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    feed.current?.prepend([{ id: `c${Date.now()}`, actor: 'Tú', action: 'comentó en', target: 'Migración a la nueva API', href: '#api', time: new Date(), kind: 'comment', detail: text }]);
    setDraft('');
  };
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Proyecto «Portal de clientes»</h3>
          <p className="ui-meta">Comenta y tu entrada aparece arriba; «Cargar más» trae la actividad anterior por páginas.</p>
        </div>
        <form className="ui-split" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'end' }} onSubmit={send}>
          <label className="mk-field">
            <span className="mk-field__label">Comentario</span>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Escribe un comentario…" />
          </label>
          <button type="submit" className="mk-button mk-button--primary" disabled={!draft.trim()}>
            Comentar
          </button>
        </form>
        <ActivityFeed ref={feed} items={RECENT} onLoadMore={loadOlder} label="Actividad del proyecto" style={{ maxHeight: '26rem' }} />
      </article>
    </div>
  );
}
