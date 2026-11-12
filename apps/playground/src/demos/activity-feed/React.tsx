import { useRef, useState, type FormEvent } from 'react';
import { ActivityFeed, ScrollArea, type ActivityFeedHandle, type ActivityFeedProps, type ActivityItem } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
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

/** The feed's own texts in English (dates follow `locale`). */
const ENGLISH: ActivityFeedProps['labels'] = {
  loadMore: 'Load more',
  loading: 'Loading…',
  retry: 'Try again',
  end: 'No more activity',
  loaded: '{count} more',
  newItem: '{count} new update',
  newItems: '{count} new updates',
  noDate: 'Undated',
  empty: 'No activity yet',
};

export default function Demo() {
  const feed = useRef<ActivityFeedHandle>(null);
  const page = useRef(0);
  const [draft, setDraft] = useState('');
  const [english, setEnglish] = useState(false);
  const loadOlder = () => new Promise<ActivityItem[]>((resolve) => setTimeout(() => resolve(PAGES[page.current++] ?? []), 700));
  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    feed.current?.prepend([{ id: `c${Date.now()}`, actor: english ? 'You' : 'Tú', action: english ? 'commented on' : 'comentó en', target: 'Migración a la nueva API', href: '#api', time: new Date(), kind: 'comment', detail: text }]);
    setDraft('');
  };
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Proyecto «Portal de clientes»</h3>
          <p className="ui-meta">El panel entero se desplaza (scroller=&quot;auto&quot;): baja y comenta, y tu entrada espera en la píldora de novedades.</p>
        </div>
        <div className="ui-row" role="group" aria-label="Idioma del feed">
          <button type="button" className="ui-pill" aria-pressed={!english} onClick={(event) => (press(event.currentTarget), setEnglish(false))}>
            Español
          </button>
          <button type="button" className="ui-pill" aria-pressed={english} onClick={(event) => (press(event.currentTarget), setEnglish(true))}>
            English
          </button>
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
        <ScrollArea label="Panel del proyecto" axis="y" style={{ height: '18rem', borderRadius: 16 }}>
          <div style={{ display: 'grid', gap: '0.75rem', padding: '0.25rem 0.25rem 0.75rem' }}>
            <p className="ui-meta">{english ? 'Latest activity first. Scroll the panel, then post a comment.' : 'Lo más reciente arriba. Desplaza el panel y luego comenta.'}</p>
            <ActivityFeed ref={feed} items={RECENT} onLoadMore={loadOlder} scroller="auto" locale={english ? 'en' : 'es'} labels={english ? ENGLISH : undefined} label={english ? 'Project activity' : 'Actividad del proyecto'} />
          </div>
        </ScrollArea>
      </article>
    </div>
  );
}
