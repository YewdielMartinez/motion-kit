import { useEffect, useState } from 'react';
import { NotificationBell } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const FEED = ['Ana aceptó la invitación', 'Factura #2041 pagada', 'Nuevo mensaje de Luis', 'Se publicó tu galería'];

export default function Demo() {
  const [unread, setUnread] = useState<string[]>([]);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(() => setUnread((list) => [FEED[list.length % FEED.length]!, ...list]), 2600);
    return () => window.clearInterval(timer);
  }, [auto]);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div className="ui-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3>Actividad</h3>
            <p className="ui-meta">{unread.length ? `${unread.length} sin leer` : 'Al día'}</p>
          </div>
          <NotificationBell count={unread.length} message={unread[0]} onOpen={() => setUnread([])} />
        </div>
        <div className="ui-row">
          <button type="button" className="ui-pill" aria-pressed={auto} onClick={() => setAuto((on) => !on)}>
            {auto ? 'Pausar llegada' : 'Llegan solas'}
          </button>
          <button type="button" className="ui-pill ui-pill--outline" onClick={() => setUnread((list) => [FEED[list.length % FEED.length]!, ...list])}>
            Una más
          </button>
        </div>
        <ul className="ui-summary">
          {unread.slice(0, 3).map((item, i) => (
            <li key={`${item}-${i}`}>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}
