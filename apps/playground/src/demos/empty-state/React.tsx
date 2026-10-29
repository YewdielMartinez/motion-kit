import { useState } from 'react';
import type { EmptyIllustration } from '@yewdiel21/motion-kit';
import { EmptyState } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const STATES: Record<string, { illustration: EmptyIllustration; title: string; description: string; action?: string }> = {
  Bandeja: { illustration: 'inbox', title: 'Todo al día', description: 'No tienes mensajes nuevos.', action: 'Escribir mensaje' },
  Carpeta: { illustration: 'folder', title: 'Carpeta vacía', description: 'Arrastra archivos aquí o súbelos.', action: 'Subir archivos' },
  Error: { illustration: 'error', title: 'No pudimos cargar esto', description: 'Revisa tu conexión e inténtalo otra vez.', action: 'Reintentar' },
  Hecho: { illustration: 'success', title: '¡Listo!', description: 'Tu reporte se envió a 12 personas.' },
};

export default function Demo() {
  const [tab, setTab] = useState('Bandeja');
  const state = STATES[tab]!;
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div className="ui-row">
          {Object.keys(STATES).map((name) => (
            <button key={name} type="button" className="ui-pill" aria-pressed={tab === name} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>
        <EmptyState illustration={state.illustration} title={state.title} description={state.description} actions={state.action ? [{ id: 'main', label: state.action }] : []} />
      </article>
    </div>
  );
}
