import { useState } from 'react';
import { TagInput } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Demo() {
  const [emails, setEmails] = useState<string[]>(['ana@estudio.mx']);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Invitar al proyecto</h3>
          <p className="ui-meta">Escribe correos; los que no lo son se rechazan con un aviso.</p>
        </div>
        <TagInput
          label="Correos"
          placeholder="nombre@empresa.com"
          value={emails}
          onChange={setEmails}
          transform={(tag) => tag.trim().toLowerCase()}
          validate={(tag) => (EMAIL.test(tag) ? null : `«${tag}» no parece un correo`)}
        />
        <button type="button" className="ui-pill" disabled={!emails.length}>
          Enviar {emails.length} {emails.length === 1 ? 'invitación' : 'invitaciones'}
        </button>
      </article>
    </div>
  );
}
