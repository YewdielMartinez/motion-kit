import { useState } from 'react';
import { TagInput } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Demo() {
  const c = useCustomize();
  const [emails, setEmails] = useState<string[]>(['ana@estudio.mx']);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Invitar al proyecto</h3>
          <p className="ui-meta">Escribe correos; los que no lo son se rechazan con un aviso.</p>
        </div>
        <TagInput
          data-customize-target=""
          size={(c.size as 'sm' | 'md' | 'lg' | undefined) ?? 'md'}
          variant={(c.variant as 'filled' | 'outlined' | undefined) ?? 'filled'}
          max={c.max as number | undefined}
          restrict={c.restrict === true}
          allowDuplicates={c.allowDuplicates === true}
          disabled={c.disabled === true}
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
