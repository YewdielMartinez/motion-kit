import { useEffect, useRef, useState } from 'react';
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

/** The "database" behind the simulated server search. */
const PATIENTS = [
  'Ana María Torres', 'Mario Ruiz', 'Marta Gil', 'Marco Sol', 'Lucía Fernández', 'Andrés Molina', 'Sofía Marín',
  'Diego Ramos', 'Valeria Campos', 'Tomás Herrera', 'Elena Márquez', 'Pablo Ortega', 'Camila Duarte', 'Martín Vega',
].map((name, i) => ({ id: `p${i}`, name, file: `HC-${(1040 + i * 7).toString()}` }));
const toItem = (p: (typeof PATIENTS)[number], group: string): CommandItem => ({ id: p.id, label: p.name, hint: p.file, group, icon: '●' });
/** Shown with an empty query, without asking the server. */
const RECENT = PATIENTS.slice(0, 4).map((p) => toItem(p, 'Recientes'));
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A pretend API: 350–650 ms of latency, relevance order decided "on the server" (names starting with the query first). */
function searchPatients(query: string, signal: { cancelled: boolean }, done: (items: CommandItem[]) => void) {
  const q = fold(query.trim());
  setTimeout(() => {
    if (signal.cancelled) return;
    const hits = PATIENTS.filter((p) => fold(p.name).includes(q) || p.file.toLowerCase().includes(q))
      .sort((a, b) => Number(!fold(a.name).startsWith(q)) - Number(!fold(b.name).startsWith(q)))
      .slice(0, 8);
    done(hits.map((p) => toItem(p, 'Pacientes')));
  }, 350 + Math.random() * 300);
}

export default function Demo() {
  const [log, setLog] = useState<string[]>([]);
  const [results, setResults] = useState<CommandItem[]>(RECENT);
  const [loading, setLoading] = useState(false);
  const pending = useRef({ cancelled: false });
  useEffect(() => () => void (pending.current.cancelled = true), []);
  const onQuery = (query: string) => {
    pending.current.cancelled = true;
    if (!query.trim()) {
      setLoading(false);
      setResults(RECENT);
      return;
    }
    const signal = { cancelled: false };
    pending.current = signal;
    setLoading(true);
    searchPatients(query, signal, (items) => {
      setResults(items);
      setLoading(false);
    });
  };
  return (
    <div className="ui-demo">
      <div className="ui-row">
        <CommandSearch items={COMMANDS} shortcut={false} placeholder="¿Qué quieres hacer?" trigger={<><span>Acciones rápidas…</span><kbd aria-hidden="true">↵</kbd></>} onSelect={(item) => setLog((list) => [item.label, ...list].slice(0, 4))} />
        <CommandSearch
          items={results}
          filter={false}
          highlight
          loading={loading}
          debounce={200}
          shortcut={false}
          placeholder="Nombre o historia clínica…"
          emptyLabel="Ningún paciente coincide"
          trigger={<><span>Buscar pacientes…</span><kbd aria-hidden="true">API</kbd></>}
          onQueryChange={onQuery}
          onSelect={(item) => setLog((list) => [`${item.label} (${item.hint})`, ...list].slice(0, 4))}
        />
      </div>
      <ul className="ui-summary" aria-live="polite">
        {log.length ? log.map((entry, i) => <li key={`${entry}-${i}`}><span>Ejecutado</span><strong>{entry}</strong></li>) : <li><span>Aún no has ejecutado nada</span></li>}
      </ul>
      <p className="ui-hint">«Buscar pacientes» simula un servidor: la consulta llega con 200 ms de espera, responde en ~0,5 s y la lista no se filtra en el navegador. Prueba «mar» o «HC-10».</p>
    </div>
  );
}
