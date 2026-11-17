import { useEffect, useState } from 'react';
import { DataTable, type DataColumn } from '@yewdiel21/motion-kit/react';
import { createStarRating, press } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';

type Member = { id: string; nombre: string; rol: string; equipo: string; activo: boolean; alta: string; proyectos: number };
type Task = { id: string; titulo: string; responsable: string; prioridad: number; vence: string };

const ROLES = ['Diseño', 'Desarrollo', 'Producto', 'Datos'];
const TEAMS = [
  { value: 'web', label: 'Web' },
  { value: 'movil', label: 'Móvil' },
  { value: 'plataforma', label: 'Plataforma' },
];
const NAMES = ['Ana Gómez', 'Luis Peña', 'Sofía Ruiz', 'Tomás Ibáñez', 'Elena Castro', 'Diego Mora', 'María Ibarra', 'Jorge Salas', 'Lucía Paredes', 'Raúl Ochoa', 'Carmen Vega', 'Pablo Núñez'];

const COLUMNS: DataColumn<Member>[] = [
  { key: 'nombre', label: 'Nombre', hideable: false },
  { key: 'rol', label: 'Rol' },
  { key: 'equipo', label: 'Equipo', type: 'select', options: TEAMS },
  { key: 'proyectos', label: 'Proyectos', type: 'number' },
  { key: 'alta', label: 'Alta', type: 'date' },
  { key: 'activo', label: 'Activo', type: 'boolean' },
];

const TASKS: Task[] = [
  { id: 't1', titulo: 'Revisar la propuesta', responsable: 'Ana Gómez', prioridad: 3, vence: '2026-11-20' },
  { id: 't2', titulo: 'Subir los iconos nuevos', responsable: 'Luis Peña', prioridad: 1, vence: '2026-11-22' },
  { id: 't3', titulo: 'Probar el pago en móvil', responsable: 'Sofía Ruiz', prioridad: 2, vence: '2026-11-24' },
  { id: 't4', titulo: 'Escribir las notas de versión', responsable: 'Elena Castro', prioridad: 2, vence: '2026-11-27' },
  { id: 't5', titulo: 'Migrar el calendario', responsable: 'Diego Mora', prioridad: 3, vence: '2026-12-02' },
];

/** A kit component inside a cell: the stars are the kit's own rating, created in the cell and destroyed with its row. */
const TASK_COLUMNS: DataColumn<Task>[] = [
  { key: 'titulo', label: 'Tarea' },
  { key: 'responsable', label: 'Responsable' },
  {
    key: 'prioridad',
    label: 'Prioridad',
    sortable: false,
    render: (value, row, cell) => {
      const host = document.createElement('div');
      host.className = 'mk-star-rating';
      cell.append(host);
      const stars = createStarRating(host, { max: 3, value: Number(value), name: `prioridad-${row.id}`, label: `Prioridad de ${row.titulo}`, labels: ['Baja', 'Media', 'Alta'] });
      return () => stars.destroy();
    },
  },
  { key: 'vence', label: 'Vence', type: 'date' },
];

const ROW_ACTIONS = [
  { id: 'archivar', label: 'Archivar', icon: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16v4H4zM6 11v8h12v-8M10 15h4"/></svg>', tone: 'accent' as const, remove: true },
  { id: 'eliminar', label: 'Eliminar', icon: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12M9 7V5h6v2M8 7l1 12h6l1-12"/></svg>', tone: 'danger' as const, remove: true },
];

const WIDTHS = [
  { id: 'full', label: 'Completo', width: '100%' },
  { id: 'tablet', label: 'Tablet · 480', width: '480px' },
  { id: 'phone', label: 'Móvil · 340', width: '340px' },
];

const fetchMembers = () =>
  new Promise<Member[]>((resolve) =>
    setTimeout(
      () =>
        resolve(
          NAMES.map((nombre, i) => ({
            id: `m${i}`,
            nombre,
            rol: ROLES[i % ROLES.length]!,
            equipo: TEAMS[i % 3]!.value,
            activo: i % 5 !== 3,
            alta: new Date(2023 + (i % 4), (i * 5) % 12, 1 + i).toISOString().slice(0, 10),
            proyectos: (i * 7) % 11,
          })),
        ),
      1200,
    ),
  );

export default function Demo() {
  const c = useCustomize();
  const [mode, setMode] = useState<'team' | 'tasks'>('team');
  const [width, setWidth] = useState('full');
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [chosen, setChosen] = useState(0);
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [note, setNote] = useState('Desliza una tarjeta o arrastra el asa ⋮⋮ para reordenar.');
  const load = () => {
    setLoading(true);
    void fetchMembers().then((list) => {
      setMembers(list);
      setLoading(false);
    });
  };
  useEffect(load, []);
  const shared = {
    'data-customize-target': true,
    density: (c.density as 'compact' | 'regular' | 'spacious' | undefined) ?? 'regular',
    striped: (c.striped as boolean | undefined) ?? false,
    dividers: (c.dividers as boolean | undefined) ?? true,
    reflow: (c.reflow as 'auto' | 'always' | 'never' | undefined) ?? 'auto',
    reflowAt: (c.reflowAt as number | undefined) ?? 520,
  } as const;
  const pill = (active: boolean, label: string, onClick: () => void) => (
    <button key={label} type="button" className="ui-pill" aria-pressed={active} onClick={(event) => (press(event.currentTarget), onClick())}>
      {label}
    </button>
  );
  return (
    <div className="ui-demo">
      <div className="ui-row" role="group" aria-label="Ejemplo">
        {pill(mode === 'team', 'Equipo', () => setMode('team'))}
        {pill(mode === 'tasks', 'Combinada', () => setMode('tasks'))}
        <span className="ui-meta">
          {mode === 'tasks' ? 'Deslizar + reordenar + estrellas' : loading ? 'Cargando equipo…' : chosen ? `${chosen} elegidas` : `${members.length} personas`}
        </span>
      </div>
      <div className="ui-row" role="group" aria-label="Ancho de la tabla">
        <span className="ui-meta">Ancho</span>
        {WIDTHS.map((option) => pill(width === option.id, option.label, () => setWidth(option.id)))}
        {mode === 'team' && (
          <button type="button" className="ui-pill" onClick={(event) => (press(event.currentTarget), load())}>
            Recargar
          </button>
        )}
      </div>
      <div style={{ width: WIDTHS.find((option) => option.id === width)!.width, maxWidth: '100%', transition: 'width 0.5s cubic-bezier(0.38, 0.49, 0, 1.5)' }}>
        {mode === 'team' ? (
          <DataTable
            {...shared}
            columns={COLUMNS}
            rows={members}
            loading={loading}
            caption="Equipo"
            pageSize={5}
            pageSizes={[5, 10]}
            selectable
            search="Buscar persona…"
            bulkActions={[{ id: 'desactivar', label: 'Desactivar' }]}
            onBulkAction={(_action, rows) => setMembers((all) => all.map((member) => (rows.some((row) => row.id === member.id) ? { ...member, activo: false } : member)))}
            onSelectionChange={(ids) => setChosen(ids.length)}
            emptyTitle="Nadie en el equipo"
          />
        ) : (
          <>
            <DataTable<Task>
              {...shared}
              columns={TASK_COLUMNS}
              rows={tasks}
              caption="Tareas"
              pageSize={0}
              search={false}
              filters={false}
              columnsMenu={false}
              selectable
              reorderable
              rowActions={ROW_ACTIONS}
              onReorder={({ id, toIndex, rows: next }) => {
                setTasks(next);
                setNote(`«${next[toIndex]?.titulo ?? id}» ahora es la tarea ${toIndex + 1}.`);
              }}
              onAction={(action, row) => {
                setTasks((all) => all.filter((task) => task.id !== row.id));
                setNote(`${action === 'archivar' ? 'Archivada' : 'Eliminada'}: «${row.titulo}».`);
              }}
              emptyTitle="Sin tareas"
              emptyDescription="Recarga la página para volver a empezar."
            />
            <p className="ui-out" aria-live="polite">
              {note}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
