import { useState } from 'react';
import { Drawer, Progress, type DrawerRootProps } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';

type Side = NonNullable<DrawerRootProps['side']>;
const SIDES: Array<[Side, string]> = [
  ['left', 'Izquierda'],
  ['right', 'Derecha'],
  ['bottom', 'Abajo'],
];

export default function Demo() {
  const c = useCustomize();
  const [side, setSide] = useState<Side>('right');
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState([
    { id: 1, label: 'Revisar contrato', done: true },
    { id: 2, label: 'Enviar presupuesto', done: false },
    { id: 3, label: 'Agendar llamada', done: false },
  ]);
  const done = tasks.filter((task) => task.done).length;
  return (
    <div className="ui-demo">
      <div className="ui-row" role="group" aria-label="Lado del panel">
        {SIDES.map(([value, label]) => (
          <button key={value} type="button" className="ui-pill" aria-pressed={side === value} onClick={() => setSide(value)}>
            {label}
          </button>
        ))}
      </div>
      <Drawer.Root side={side} open={open} onOpenChange={setOpen} labels={{ close: (c.closeLabel as string) || undefined }}>
        <Drawer.Trigger className="mk-button">
          <span className="mk-icon">checklist</span>Tareas de hoy
        </Drawer.Trigger>
        <Drawer.Content data-customize-target="" size={(c.size as 'sm' | 'md' | 'lg') ?? 'md'} dividers={Boolean(c.dividers)}>
          <Drawer.Header>
            <div>
              <Drawer.Title>Tareas de hoy</Drawer.Title>
              <Drawer.Description>
                {done} de {tasks.length} completadas
              </Drawer.Description>
            </div>
            <Drawer.Close />
          </Drawer.Header>
          <Drawer.Body>
            <div className="ui-form">
              <Progress value={done} max={tasks.length} label="Tareas completadas" />
              {tasks.map((task) => (
                <label key={task.id} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <input type="checkbox" className="mk-checkbox" checked={task.done} onChange={() => setTasks((list) => list.map((item) => (item.id === task.id ? { ...item, done: !item.done } : item)))} />
                  <span>{task.label}</span>
                </label>
              ))}
            </div>
          </Drawer.Body>
          <Drawer.Footer>
            <button type="button" className="mk-button" data-mk-close="">
              Listo
            </button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
      <p className="ui-out" aria-live="polite">
        Panel {open ? 'abierto' : 'cerrado'} · {done}/{tasks.length} tareas
      </p>
    </div>
  );
}
