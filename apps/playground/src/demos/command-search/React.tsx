import { useState } from 'react';
import { CommandSearch, type CommandItem } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const COMMANDS: CommandItem[] = [
  { id: 'new-note', label: 'Nueva nota', group: 'Acciones', hint: 'N', icon: '+' },
  { id: 'new-patient', label: 'Nuevo paciente', group: 'Acciones', icon: '+' },
  { id: 'schedule', label: 'Agendar cita', group: 'Acciones', keywords: ['calendario', 'reserva'], icon: '+' },
  { id: 'theme', label: 'Cambiar a modo oscuro', group: 'Preferencias', keywords: ['tema', 'dark'], icon: '◐' },
  { id: 'charts', label: 'Ver indicadores', group: 'Ir a', keywords: ['métricas', 'gráficas'] },
  { id: 'finance', label: 'Ver finanzas', group: 'Ir a', keywords: ['ingresos', 'gastos'] },
];

export default function Demo() {
  const [log, setLog] = useState<string[]>([]);
  return (
    <div className="ui-demo">
      <CommandSearch items={COMMANDS} shortcut={false} placeholder="¿Qué quieres hacer?" trigger={<><span>Acciones rápidas…</span><kbd aria-hidden="true">↵</kbd></>} onSelect={(item) => setLog((list) => [item.label, ...list].slice(0, 4))} />
      <ul className="ui-summary" aria-live="polite">
        {log.length ? log.map((entry, i) => <li key={`${entry}-${i}`}><span>Ejecutado</span><strong>{entry}</strong></li>) : <li><span>Aún no has ejecutado nada</span></li>}
      </ul>
      <p className="ui-hint">El atajo global queda para la columna vanilla; aquí se abre con el botón.</p>
    </div>
  );
}
