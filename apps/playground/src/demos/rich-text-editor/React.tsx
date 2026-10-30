import { useState } from 'react';
import { RichTextEditor } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const START = '<p>Hola equipo,</p><p>Esta semana cerramos el <strong>sprint 14</strong>. Pendientes:</p><ol><li>Revisar textos legales</li><li>Probar el pago en móvil</li></ol>';

export default function Demo() {
  const [html, setHtml] = useState(START);
  const [text, setText] = useState('');
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Nota para el equipo</h3>
          <p className="ui-meta">Una barra más corta y la vista previa del HTML limpio al lado.</p>
        </div>
        <RichTextEditor
          value={html}
          onChange={(next, plain) => {
            setHtml(next);
            setText(plain);
          }}
          toolbar={['bold', 'italic', 'strike', '|', 'ul', 'ol', 'quote', '|', 'link', 'clear']}
          label="Nota para el equipo"
        />
        <div className="ui-row">
          <button type="button" className="ui-pill" onClick={() => setHtml(START)}>
            Restaurar
          </button>
          <span className="ui-meta">{text ? `${text.length} caracteres` : 'Escribe algo'}</span>
        </div>
        <pre style={{ margin: 0, padding: '0.75rem', borderRadius: 12, background: 'var(--mk-surface-2)', fontSize: '0.75rem', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{html}</pre>
      </article>
    </div>
  );
}
