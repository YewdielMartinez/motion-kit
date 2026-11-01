import { useRef, useState } from 'react';
import { DrilldownMenu, type DrilldownMenuHandle } from '@yewdiel21/motion-kit/react';
import type { DrilldownMenuItem } from '@yewdiel21/motion-kit';
import '../_shared/ui-demo.css';
import '../_shared/intent-demos.css';

const ACTIONS: DrilldownMenuItem[] = [
  { id: 'project', label: 'Proyecto', description: 'Compartir, exportar y organizar', children: [
    { id: 'share', label: 'Compartir', description: 'Elige cómo invitar a tu equipo', children: [
      { id: 'link', label: 'Copiar enlace', description: 'Acceso de lectura al proyecto' },
      { id: 'invite', label: 'Invitar por correo', description: 'Envía una invitación al equipo' },
      { id: 'public', label: 'Publicar en la web', description: 'Disponible en el plan Pro', disabled: true },
    ] },
    { id: 'export', label: 'Exportar', children: [
      { id: 'pdf', label: 'Documento PDF', description: 'Listo para presentar' },
      { id: 'images', label: 'Imágenes PNG', description: 'Una imagen por página' },
    ] },
    { id: 'templates', label: 'Plantillas guardadas', description: 'Un nivel vacío también se puede visitar', children: [] },
  ] },
  { id: 'workspace', label: 'Espacio de trabajo', children: [
    { id: 'appearance', label: 'Apariencia', children: [
      { id: 'light', label: 'Tema claro' },
      { id: 'dark', label: 'Tema oscuro' },
    ] },
    { id: 'members', label: 'Administrar miembros' },
  ] },
  { id: 'help', label: 'Abrir ayuda', description: 'Guías y atajos de teclado' },
];

export default function Demo() {
  const menu = useRef<DrilldownMenuHandle>(null);
  const [path, setPath] = useState<string[]>([]);
  const [status, setStatus] = useState('Elige una acción. Proyecto → Compartir tiene tres niveles.');
  return <div className="ui-demo actions-demo">
    <article className="ui-card" style={{ maxWidth: '30rem', width: '100%' }}>
      <div><h3>Acciones del proyecto</h3><p className="ui-meta">Entra en un grupo y vuelve con la flecha, la ruta o Escape.</p></div>
      <DrilldownMenu
        ref={menu}
        items={ACTIONS}
        label="Todas las acciones"
        backLabel="Volver"
        emptyText="Aún no hay plantillas guardadas"
        path={path}
        onPathChange={setPath}
        onSelect={(item, selectedPath) => setStatus(`${item.label} · ${selectedPath.join(' / ')}`)}
      />
      <div className="ui-row">
        <button type="button" className="ui-pill" disabled={!path.length} onClick={() => menu.current?.back()}>Volver un nivel</button>
        <button type="button" className="ui-pill" disabled={!path.length} onClick={() => menu.current?.reset()}>Ir al inicio</button>
      </div>
      <p className="ui-out" role="status" aria-live="polite">{status}</p>
    </article>
  </div>;
}
