import { useState } from 'react';
import { matchesFilter, type FilterField, type FilterGroup } from '@yewdiel21/motion-kit';
import { FilterBuilder } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const FIELDS: FilterField[] = [
  { key: 'nombre', label: 'Nombre' },
  { key: 'plan', label: 'Plan', type: 'select', options: [{ value: 'gratis', label: 'Gratis' }, { value: 'pro', label: 'Pro' }, { value: 'equipo', label: 'Equipo' }] },
  { key: 'asientos', label: 'Asientos', type: 'number' },
];
const CUSTOMERS = [
  { nombre: 'Ana Gómez', plan: 'pro', asientos: 3 },
  { nombre: 'Estudio Faro', plan: 'equipo', asientos: 18 },
  { nombre: 'Luis Peña', plan: 'gratis', asientos: 1 },
  { nombre: 'Pixel & Co.', plan: 'equipo', asientos: 42 },
  { nombre: 'Sofía Ruiz', plan: 'pro', asientos: 5 },
];

export default function Demo() {
  const [filter, setFilter] = useState<FilterGroup>({ id: 'root', combinator: 'or', rules: [{ id: 'a', field: 'plan', operator: 'is', value: 'equipo' }, { id: 'b', field: 'asientos', operator: 'gt', value: 4 }] });
  const shown = CUSTOMERS.filter((customer) => matchesFilter(customer, filter, FIELDS));
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <h3>Clientes</h3>
        <FilterBuilder fields={FIELDS} value={filter} onChange={setFilter} maxDepth={1} />
        <p className="ui-meta">
          {shown.length} de {CUSTOMERS.length}: {shown.map((customer) => customer.nombre).join(', ') || '—'}
        </p>
      </article>
    </div>
  );
}
