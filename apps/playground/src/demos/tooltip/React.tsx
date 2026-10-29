import { useState } from 'react';
import { Tooltip } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText('https://motion-kit.dev/invitacion/7Q2K').catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Invita a tu equipo</h3>
          <p className="ui-meta">El tooltip cambia de texto al copiar.</p>
        </div>
        <div className="ui-row">
          <code className="ui-meta" style={{ overflowWrap: 'anywhere' }}>motion-kit.dev/invitacion/7Q2K</code>
          <Tooltip content={copied ? '¡Copiado!' : 'Copiar enlace'}>
            <button type="button" className="ui-pill" onClick={copy}>
              Copiar
            </button>
          </Tooltip>
        </div>
      </article>
    </div>
  );
}
