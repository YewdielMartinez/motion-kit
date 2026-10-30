import { useState } from 'react';
import { Timeline, type TimelineEvent } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const HISTORY: TimelineEvent[] = [
  { id: 'v3', title: 'Versión 3 publicada', description: 'Nueva paleta y tipografía del sitio.', time: hoursAgo(1), status: 'current', icon: '🚀', meta: 'Sofía Ruiz' },
  { id: 'qa', title: 'Revisión de QA aprobada', description: '42 casos, ningún bloqueo.', time: hoursAgo(5), status: 'done', icon: '✓', meta: 'Luis Peña' },
  { id: 'fix', title: 'Error en el pago con tarjeta', description: 'Corregido el redondeo de los centavos.', time: hoursAgo(28), status: 'error', icon: '!', meta: 'Tomás Ibáñez' },
  { id: 'brief', title: 'Brief firmado', time: hoursAgo(52), status: 'done', icon: '✍️', meta: 'Melon Mind' },
];

const CHANGES = [
  { title: 'Textos de la portada actualizados', icon: '✏️', meta: 'Ana Gómez' },
  { title: 'Imágenes optimizadas (−38 %)', icon: '🖼️', meta: 'Diego Mora' },
  { title: 'Formulario de contacto con validación', icon: '🧩', meta: 'Elena Castro' },
];

export default function Demo() {
  const [events, setEvents] = useState(HISTORY);
  const [alternate, setAlternate] = useState(true);
  const next = CHANGES[(events.length - HISTORY.length) % CHANGES.length]!;
  const register = () =>
    setEvents((list) => [
      { id: `c${Date.now()}`, title: next.title, icon: next.icon, meta: next.meta, time: new Date().toISOString(), status: 'current' },
      ...list.map((event) => (event.status === 'current' ? { ...event, status: 'done' as const } : event)),
    ]);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Historial del proyecto</h3>
          <p className="ui-meta">Lo más nuevo arriba, agrupado por día. Registra un cambio: entra al principio y el anterior pasa a hecho.</p>
        </div>
        <div className="ui-row">
          <button type="button" className="ui-pill" onClick={register}>
            Registrar cambio
          </button>
          <button type="button" className="ui-pill" aria-pressed={alternate} onClick={() => setAlternate((on) => !on)}>
            A los dos lados
          </button>
          <button type="button" className="ui-pill" disabled={events.length <= 1} onClick={() => setEvents((list) => list.slice(1))}>
            Deshacer el último
          </button>
        </div>
        <Timeline events={events} layout={alternate ? 'alternate' : 'start'} group label="Historial del proyecto" />
      </article>
    </div>
  );
}
