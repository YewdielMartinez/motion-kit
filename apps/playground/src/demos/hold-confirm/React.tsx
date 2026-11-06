import { useEffect, useRef, useState } from 'react';
import { HoldConfirm } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';
import { cascadeOut, popIn, TRASH } from './trash';

export default function Demo() {
  const [log, setLog] = useState({ count: 0, last: '' });
  const [items, setItems] = useState(TRASH);
  const [leaving, setLeaving] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const empty = useRef<HTMLParagraphElement>(null);
  const cancel = useRef(() => {});
  const wasEmpty = useRef(false);
  const isEmpty = !items.length;

  useEffect(() => () => cancel.current(), []);
  useEffect(() => {
    if (isEmpty && !wasEmpty.current) popIn(empty.current);
    wasEmpty.current = isEmpty;
  }, [isEmpty]);

  const confirmed = (last: string) => setLog((prev) => ({ count: prev.count + 1, last }));
  const emptyTrash = () => {
    cancel.current();
    setLeaving(true);
    cancel.current = cascadeOut([...(list.current?.children ?? [])] as HTMLElement[], () => {
      setItems([]);
      setLeaving(false);
    });
  };
  const restore = () => {
    cancel.current();
    setLeaving(false);
    setItems(TRASH);
  };

  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Eliminar la cuenta</h3>
          <p className="ui-meta">Mantén pulsado el botón (o Espacio) para confirmar. Soltar antes lo cancela.</p>
        </div>
        <div className="ui-row">
          <HoldConfirm duration={1400} doneLabel="Cuenta eliminada" onConfirm={() => confirmed('Cuenta eliminada')}>
            Eliminar cuenta
          </HoldConfirm>
          <HoldConfirm className="mk-hold-confirm--neutral" duration={900} holdingLabel="Publicando…" doneLabel="Publicado" onConfirm={() => confirmed('Publicado')}>
            Publicar
          </HoldConfirm>
        </div>
        <p className="ui-out" aria-live="polite">
          {log.count ? `${log.count} ${log.count === 1 ? 'confirmación' : 'confirmaciones'} · última: ${log.last}` : 'Nada confirmado'}
        </p>
      </article>
      <article className="ui-card">
        <div>
          <h3>Vaciar la papelera</h3>
          <p className="ui-meta">{isEmpty ? 'Nada que borrar.' : `${items.length} elementos se borrarán para siempre.`}</p>
        </div>
        <ul className="ui-summary" ref={list}>
          {items.map((item) => (
            <li key={item}>
              <span>{item}</span>
              <strong>12 KB</strong>
            </li>
          ))}
        </ul>
        {isEmpty && (
          <p className="ui-meta" ref={empty}>
            La papelera está vacía.
          </p>
        )}
        <div className="ui-row">
          <HoldConfirm disabled={isEmpty || leaving} duration={1200} holdingLabel="Sigue pulsando…" doneLabel="Papelera vacía" onConfirm={emptyTrash}>
            Vaciar papelera
          </HoldConfirm>
          <button type="button" className="mk-button mk-button--text" onClick={restore}>
            Restaurar
          </button>
        </div>
      </article>
    </div>
  );
}
