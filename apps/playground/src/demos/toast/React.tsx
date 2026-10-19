import { toast } from '@yewdiel21/motion-kit/react';

// The vanilla column already mounts the deck (<mk-toaster>); both columns share the store.
export default function Demo() {
  return (
    <div className="demo-stack">
      <div className="row">
        <button type="button" className="mk-button mk-button--primary" onClick={(event) => toast('Guardado desde React', { origin: event.currentTarget })}>
          Guardar
        </button>
        <button type="button" className="mk-button mk-button--tonal" onClick={() => toast('Sin icono', { tone: 'neutral' })}>
          Neutral
        </button>
      </div>
      <p className="out">Un solo store: el mismo deck muestra los toasts de las dos columnas.</p>
    </div>
  );
}
