import { useRef, useState } from 'react';
import { useTabs } from '@yewdiel21/motion-kit/react';

const FILTERS = ['Hoy', 'Semana', 'Mes'];

export default function Demo() {
  const tabs = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState(new Set(['Hoy']));
  const [notify, setNotify] = useState(true);
  const [menu, setMenu] = useState(false);
  useTabs(tabs);
  const toggle = (filter: string) =>
    setFilters((current) => {
      const next = new Set(current);
      if (next.has(filter)) next.delete(filter);
      else next.add(filter);
      return next;
    });
  return (
    <div className="controls-demo">
      <div className="row">
        <button type="button" className="mk-button mk-button--primary">
          <span className="mk-icon">add</span>Crear tarea
        </button>
        <button type="button" className="mk-button mk-button--outlined">Cancelar</button>
      </div>
      <label className="mk-field">
        <span className="mk-field__label">Descripción</span>
        <textarea placeholder="Escribe algo…" />
      </label>
      <label className="row">
        <input type="checkbox" role="switch" className="mk-switch" checked={notify} onChange={(event) => setNotify(event.target.checked)} />
        Notificaciones {notify ? 'activadas' : 'desactivadas'}
      </label>
      <div className="row">
        {FILTERS.map((filter) => (
          <button key={filter} type="button" className="mk-chip mk-chip--filter" aria-pressed={filters.has(filter)} onClick={() => toggle(filter)}>
            {filter}
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" className="mk-status">
          <span className="mk-status__dot" />
          <span>Disponible para proyectos</span>
          <span className="mk-status__sep" aria-hidden="true" />
          <span className="mk-status__muted">Agenda una llamada</span>
          <span className="mk-icon" aria-hidden="true">arrow_forward</span>
        </button>
      </div>
      <div ref={tabs} className="mk-segmented" data-mk="tabs">
        <button type="button" data-mk-tab aria-selected="true">Claro</button>
        <button type="button" data-mk-tab>Oscuro</button>
        <button type="button" data-mk-tab>Sistema</button>
        <span data-mk-indicator />
      </div>
      <div className="glass-stage">
        <button type="button" className="mk-button mk-glass">
          <span className="mk-glass__shadow" aria-hidden="true" />
          <span className="mk-icon">shopping_bag</span>Go to store
        </button>
        <button type="button" className="mk-burger" aria-expanded={menu} aria-label="Menú" onClick={() => setMenu((open) => !open)}>
          <span />
          <span />
          <span />
        </button>
      </div>
    </div>
  );
}
