import { useEffect, useRef, useState } from 'react';
import { SaveStatus, type SaveStatusHandle } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import './demo.css';

/** The fake server answers in this long. */
const LATENCY = 1100;

export default function Demo() {
  const c = useCustomize();
  const status = useRef<SaveStatusHandle>(null);
  const [text, setText] = useState('Reunión del lunes: revisar el presupuesto y fijar la fecha de entrega.');
  const [fail, setFail] = useState(false);
  const [saves, setSaves] = useState(0);
  const failing = useRef(fail);
  failing.current = fail;
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const open = timers.current;
    return () => open.forEach((id) => window.clearTimeout(id));
  }, []);

  // What schedule() runs: a fake request that fails while «Simular error de red» is on.
  const save = () =>
    new Promise<void>((resolve, reject) => {
      const id = window.setTimeout(() => {
        timers.current.delete(id);
        if (failing.current) reject(new Error('Sin conexión'));
        else {
          setSaves((n) => n + 1);
          resolve();
        }
      }, LATENCY);
      timers.current.add(id);
    });

  return (
    <div className="ss-demo">
      <article className="ss-card">
        <header className="ss-head">
          <div>
            <h3>Acta de la reunión</h3>
            <p>Se guarda sola, un momento después de que dejes de escribir.</p>
          </div>
          <SaveStatus
            ref={status}
            size={c.size as 'sm' | 'md' | 'lg' | undefined}
            variant={c.variant as 'pill' | 'plain' | undefined}
            showTime={c.showTime as boolean | undefined}
            delay={c.delay as number | undefined}
            minSaving={c.minSaving as number | undefined}
            data-customize-target
          />
        </header>
        <label className="mk-field ss-note">
          <span className="mk-field__label">Notas</span>
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              status.current?.schedule(save);
            }}
          />
        </label>
        <div className="ss-actions">
          <label className="ss-toggle">
            <input type="checkbox" role="switch" className="mk-switch" checked={fail} onChange={(event) => setFail(event.target.checked)} />
            Simular error de red
          </label>
          <button
            type="button"
            className="mk-button mk-button--tonal"
            onClick={(event) => {
              press(event.currentTarget);
              void status.current?.flush();
            }}
          >
            Guardar ahora
          </button>
        </div>
        <p className="ss-saves" aria-live="off">
          {saves === 0 ? 'Aún no se ha guardado nada.' : `Guardados en el servidor: ${saves}`}
        </p>
      </article>
    </div>
  );
}
