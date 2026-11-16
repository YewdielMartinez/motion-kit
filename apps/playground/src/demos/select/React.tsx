import { useState } from 'react';
import { Select } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import './demo.css';

const owners = [
  { value: 'ana', label: 'Ana Gómez', group: 'Diseño' }, { value: 'luis', label: 'Luis Peña', group: 'Diseño' },
  { value: 'mar', label: 'Mar Ibarra', group: 'Código' }, { value: 'leo', label: 'Leo Ruiz', group: 'Código' },
];
const priorities = [{ value: 'low', label: 'Baja' }, { value: 'normal', label: 'Normal' }, { value: 'high', label: 'Alta' }];

export default function Demo() {
  const c = useCustomize();
  const [owner, setOwner] = useState('');
  const [priority, setPriority] = useState('normal');
  const shared = { size: (c.size as 'sm' | 'md' | 'lg' | undefined) ?? 'md', variant: (c.variant as 'filled' | 'outlined' | undefined) ?? 'filled', disabled: c.disabled === true } as const;
  return <section className="select-demo">
    <header><small>NUEVA TAREA</small><h3>¿Quién la lleva?</h3></header>
    <div className="select-demo__row">
      <div className="select-demo__field"><span>Responsable</span><Select data-customize-target="" {...shared} label="Responsable" name="owner" placeholder="Elige a alguien" options={owners} value={owner} onChange={setOwner} /></div>
      <div className="select-demo__field"><span>Prioridad</span><Select data-customize-target="" {...shared} label="Prioridad" name="priority" options={priorities} value={priority} onChange={setPriority} /></div>
    </div>
    <p aria-live="polite">{owners.find((item) => item.value === owner)?.label ?? 'Sin responsable todavía'} · prioridad <strong>{priorities.find((item) => item.value === priority)?.label}</strong>.</p>
  </section>;
}
