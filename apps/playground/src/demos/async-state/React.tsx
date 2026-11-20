import { useRef, useState } from 'react';
import { AsyncState, Skeleton, type AsyncStateHandle } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { LABELS, STATUS_TEXT, TASKS, emptyDetail, fakeLoad, type LoadMode, type Task } from './data';
import './demo.css';

export default function Demo() {
  const c = useCustomize();
  const box = useRef<AsyncStateHandle>(null);
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [status, setStatus] = useState<keyof typeof STATUS_TEXT>('ready');

  const load = (mode: LoadMode) => {
    let attempt = 0;
    // The function is what «Reintentar» runs again.
    void box.current?.run(() => fakeLoad(mode, ++attempt), {
      render: setTasks,
      isEmpty: (list) => list.length === 0,
      emptyDetail,
    });
  };
  const button = (mode: LoadMode, label: string, primary = false) => (
    <button
      type="button"
      className={`mk-button ${primary ? 'mk-button--primary' : 'mk-button--tonal'}`}
      onClick={(event) => {
        press(event.currentTarget);
        load(mode);
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="ad-demo">
      <article className="ad-card">
        <header className="ad-head">
          <div>
            <h3>Tareas del equipo</h3>
            <p aria-live="off">Estado: {STATUS_TEXT[status]}</p>
          </div>
          <div className="ad-bar">
            {button('ok', 'Cargar', true)}
            {button('error', 'Error')}
            {button('empty', 'Vacío')}
          </div>
        </header>
        <AsyncState
          ref={box}
          labels={LABELS}
          variant={c.variant as 'plain' | 'card' | undefined}
          duration={c.duration as number | undefined}
          blur={c.blur as number | undefined}
          minLoading={c.minLoading as number | undefined}
          onStateChange={(next) => setStatus(next)}
          onAction={(id) => id === 'reload' && load('ok')}
          loading={
            <div className="ad-skeleton">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} shape="avatar" label="Cargando tarea" />
              ))}
            </div>
          }
          data-customize-target
        >
          <ul className="ad-list">
            {tasks.map((task) => (
              <li key={task.id} className="ad-task">
                <span className="ad-task__avatar" aria-hidden="true">{task.initials}</span>
                <span className="ad-task__text">
                  <strong>{task.title}</strong>
                  <span>{task.owner}</span>
                </span>
                <span className="ad-task__tag">{task.tag}</span>
              </li>
            ))}
          </ul>
        </AsyncState>
      </article>
    </div>
  );
}
