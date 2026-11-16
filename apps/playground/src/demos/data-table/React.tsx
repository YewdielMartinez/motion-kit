import { useEffect, useState } from 'react';
import { DataTable, type DataColumn } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';

type Member = { id: string; nombre: string; rol: string; equipo: string; activo: boolean; alta: string; proyectos: number };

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
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [chosen, setChosen] = useState(0);
  const load = () => {
    setLoading(true);
    void fetchMembers().then((list) => {
      setMembers(list);
      setLoading(false);
    });
  };
  useEffect(load, []);
  return (
    <div className="ui-demo">
      <div className="ui-row">
        <button type="button" className="ui-pill" onClick={load}>
          Recargar
        </button>
        <span className="ui-meta">{loading ? 'Cargando equipo…' : chosen ? `${chosen} elegidas` : `${members.length} personas`}</span>
      </div>
      <DataTable
        columns={COLUMNS}
        rows={members}
        loading={loading}
        data-customize-target
        density={(c.density as 'compact' | 'regular' | 'spacious' | undefined) ?? 'regular'}
        striped={(c.striped as boolean | undefined) ?? false}
        dividers={(c.dividers as boolean | undefined) ?? true}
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
    </div>
  );
}
