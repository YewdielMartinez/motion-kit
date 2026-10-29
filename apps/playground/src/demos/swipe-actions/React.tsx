import { useState } from 'react';
import { SwipeActions } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const TASKS = [
  { id: 't1', title: 'Revisar contrato', meta: 'Hoy · 10:00' },
  { id: 't2', title: 'Enviar presupuesto', meta: 'Hoy · 12:30' },
  { id: 't3', title: 'Agendar llamada con Ana', meta: 'Mañana' },
  { id: 't4', title: 'Actualizar portafolio', meta: 'Viernes' },
];

export default function Demo() {
  const [tasks, setTasks] = useState(TASKS);
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="ui-demo">
      <SwipeActions
        onAction={(action, row) => {
          const id = row.dataset.id!;
          if (action === 'done') setDone((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
          if (action === 'remove') setTasks((list) => list.filter((task) => task.id !== id));
        }}
      >
        {tasks.map((task) => (
          <SwipeActions.Row
            key={task.id}
            data-id={task.id}
            left={[{ id: 'done', label: done.includes(task.id) ? `Reabrir ${task.title}` : `Completar ${task.title}`, icon: <span className="mk-icon">check</span>, tone: 'accent' }]}
            right={[{ id: 'remove', label: `Eliminar ${task.title}`, icon: <span className="mk-icon">delete</span>, tone: 'danger', remove: true, primary: true }]}
          >
            <span className="ui-avatar" aria-hidden="true" style={{ width: '2.5rem', height: '2.5rem', opacity: done.includes(task.id) ? 0.4 : 1 }}>
              {done.includes(task.id) ? '✓' : task.title[0]}
            </span>
            <span style={{ display: 'grid', minWidth: 0 }}>
              <strong style={{ textDecoration: done.includes(task.id) ? 'line-through' : 'none' }}>{task.title}</strong>
              <span className="ui-meta">{task.meta}</span>
            </span>
          </SwipeActions.Row>
        ))}
      </SwipeActions>
      <div className="ui-row">
        <span className="ui-out" aria-live="polite">
          {tasks.length} tareas · {done.length} completadas
        </span>
        <button type="button" className="ui-pill" onClick={() => setTasks(TASKS)}>
          Restaurar
        </button>
      </div>
    </div>
  );
}
