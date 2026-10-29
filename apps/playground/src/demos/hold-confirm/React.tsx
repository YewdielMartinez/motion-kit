import { useState } from 'react';
import { HoldConfirm } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [items, setItems] = useState(['Factura #2041', 'Factura #2042', 'Factura #2043']);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Vaciar la papelera</h3>
          <p className="ui-meta">{items.length ? `${items.length} elementos se borrarán para siempre.` : 'La papelera está vacía.'}</p>
        </div>
        <ul className="ui-summary">
          {items.map((item) => (
            <li key={item}>
              <span>{item}</span>
              <strong>12 KB</strong>
            </li>
          ))}
        </ul>
        <div className="ui-row">
          <HoldConfirm disabled={!items.length} duration={1200} holdingLabel="Sigue pulsando…" doneLabel="Papelera vacía" onConfirm={() => setItems([])}>
            Vaciar papelera
          </HoldConfirm>
          <button type="button" className="mk-button mk-button--text" onClick={() => setItems(['Factura #2041', 'Factura #2042', 'Factura #2043'])}>
            Restaurar
          </button>
        </div>
      </article>
    </div>
  );
}
