import { useState } from 'react';
import { EditableTable, type EditableColumn } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

type Task = { id: string; tarea: string; responsable: string; entrega: string; horas: number; hecha: boolean };

const PEOPLE = ['Ana Gómez', 'Luis Peña', 'Sofía Ruiz', 'Tomás Ibáñez'].map((name) => ({ value: name, label: name }));
const START: Task[] = [
  { id: 't1', tarea: 'Bocetos de la portada', responsable: 'Ana Gómez', entrega: '2026-11-04', horas: 6, hecha: true },
  { id: 't2', tarea: 'Componentes de formulario', responsable: 'Luis Peña', entrega: '2026-11-07', horas: 12, hecha: false },
  { id: 't3', tarea: 'Pruebas con usuarios', responsable: 'Sofía Ruiz', entrega: '2026-11-12', horas: 8, hecha: false },
];
const COLUMNS: EditableColumn<Task>[] = [
  { key: 'tarea', label: 'Tarea', required: true },
  { key: 'responsable', label: 'Responsable', type: 'select', options: PEOPLE },
  { key: 'entrega', label: 'Entrega', type: 'date' },
  { key: 'horas', label: 'Horas', type: 'number', min: 0.5, max: 40 },
  { key: 'hecha', label: 'Hecha', type: 'boolean' },
];

export default function Demo() {
  const [tasks, setTasks] = useState(START);
  const [saved, setSaved] = useState<string | null>(null);
  const total = tasks.reduce((sum, task) => sum + task.horas, 0);
  return (
    <div className="ui-demo">
      <EditableTable
        columns={COLUMNS}
        rows={tasks}
        caption="Tareas del sprint"
        pageSize={0}
        search={false}
        filters={false}
        columnsMenu={false}
        newRow={() => ({ tarea: '', responsable: 'Ana Gómez', entrega: '2026-11-15', horas: 1, hecha: false })}
        onSave={async (changes, rows) => {
          await new Promise((resolve) => setTimeout(resolve, 700));
          setTasks(rows);
          setSaved(`Guardado: ${changes.length} ${changes.length === 1 ? 'cambio' : 'cambios'}`);
        }}
      />
      <p className="ui-out" aria-live="polite">
        {saved ?? 'Edita y guarda'} · {total} horas en total
      </p>
    </div>
  );
}
