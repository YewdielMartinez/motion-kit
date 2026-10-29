import { useState } from 'react';
import type { BreadcrumbItem } from '@yewdiel21/motion-kit';
import { Breadcrumb } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const FOLDERS = ['Documentos', 'Facturas', '2026', 'Noviembre', 'Proveedores'];

export default function Demo() {
  const [depth, setDepth] = useState(3);
  const items: BreadcrumbItem[] = [{ label: 'Mi unidad', href: '#' }, ...FOLDERS.slice(0, depth).map((label) => ({ label, href: '#' }))].map((item, i, all) =>
    i === all.length - 1 ? { label: item.label } : item,
  );
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <Breadcrumb items={items} maxItems={4} onNavigate={(_, index, event) => {
          event.preventDefault();
          setDepth(index);
        }} />
        <div className="ui-row">
          <button type="button" className="ui-pill" disabled={depth >= FOLDERS.length} onClick={() => setDepth((d) => Math.min(FOLDERS.length, d + 1))}>
            Entrar en «{FOLDERS[depth] ?? '—'}»
          </button>
          <button type="button" className="ui-pill" disabled={depth === 0} onClick={() => setDepth((d) => Math.max(0, d - 1))}>
            Volver
          </button>
        </div>
      </article>
    </div>
  );
}
