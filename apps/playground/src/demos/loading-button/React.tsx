import { useState } from 'react';
import { LoadingButton } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [fail, setFail] = useState(false);
  const [published, setPublished] = useState(0);
  const publish = () =>
    new Promise<void>((resolve, reject) =>
      window.setTimeout(() => {
        if (fail) reject(new Error('sin conexión'));
        else {
          setPublished((n) => n + 1);
          resolve();
        }
      }, 1100),
    );
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Nueva entrada del blog</h3>
          <p className="ui-meta">{published ? `Publicada ${published} ${published === 1 ? 'vez' : 'veces'}.` : 'Borrador sin publicar.'}</p>
        </div>
        <label className="ui-meta" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input type="checkbox" checked={fail} onChange={(event) => setFail(event.target.checked)} /> Simular un error de red
        </label>
        <LoadingButton className="mk-button mk-button--primary" action={publish} labels={{ loading: 'Publicando…', success: 'Publicada', error: 'No se pudo publicar' }}>
          Publicar
        </LoadingButton>
      </article>
    </div>
  );
}
