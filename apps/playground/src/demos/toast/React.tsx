import { useEffect, useState } from 'react';
import { Toaster, toast } from '@yewdiel21/motion-kit/react';

const many = () => ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'].forEach((text, i) => setTimeout(() => toast(`Aviso ${text}`), i * 180));

export default function Demo() {
  // One deck per page: in the Comparar view the Vanilla column already mounts <mk-toaster>.
  const [ownDeck, setOwnDeck] = useState(false);
  useEffect(() => {
    setOwnDeck(!document.querySelector('mk-toaster, .mk-toaster'));
  }, []);
  return (
    <div className="demo-stack">
      <div className="row">
        <button type="button" className="mk-button mk-button--primary" onClick={(event) => toast('Enlace copiado', { origin: event.currentTarget })}>
          <span className="mk-icon">link</span>Copiar enlace
        </button>
        <button type="button" className="mk-button mk-button--tonal" onClick={() => toast('Cambios guardados')}>
          Sin origen
        </button>
        <button type="button" className="mk-button mk-button--outlined" onClick={() => toast('No se pudo guardar', { tone: 'error' })}>
          Error
        </button>
        <button type="button" className="mk-button mk-button--text" onClick={() => toast('Tarea archivada', { tone: 'info', action: { label: 'Deshacer', onClick: () => toast('Restaurada') } })}>
          Con acción
        </button>
        <button type="button" className="mk-button" onClick={many}>
          Cinco seguidos
        </button>
      </div>
      <p className="out">Pasa el ratón por la pila para abrirla; desliza un toast hacia arriba para quitarlo.</p>
      {ownDeck && <Toaster />}
    </div>
  );
}
