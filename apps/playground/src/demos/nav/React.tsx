import { useRef, useState } from 'react';
import { NAV_STYLES, Nav, useTabs, type NavStyle } from '@yewdiel21/motion-kit/react';

const PAGES = [
  { value: 'home', label: 'Inicio', icon: <span className="mk-icon">home</span> },
  { value: 'tasks', label: 'Tareas', icon: <span className="mk-icon">check_circle</span> },
  { value: 'calendar', label: 'Calendario', icon: <span className="mk-icon">calendar_month</span> },
  { value: 'notes', label: 'Notas', icon: <span className="mk-icon">sticky_note_2</span>, hideOnMobile: true },
];

export default function Demo() {
  const [style, setStyle] = useState<NavStyle>('tasks');
  const [accent, setAccent] = useState(false);
  const [page, setPage] = useState('home');
  const tabs = useRef<HTMLDivElement>(null);
  useTabs(tabs, { onSelect: (index) => setStyle(NAV_STYLES[index]!) });
  return (
    <div className="demo-stack">
      <div className="mk-segmented" ref={tabs}>
        {NAV_STYLES.map((name) => (
          <button key={name} type="button" data-mk-tab="" aria-selected={name === 'tasks'}>
            {name}
          </button>
        ))}
        <span data-mk-indicator="" />
      </div>
      <label className="row">
        <input type="checkbox" role="switch" className="mk-switch" checked={accent} onChange={(event) => setAccent(event.target.checked)} />
        <span>Acento</span>
      </label>
      <div className="shell-box">
        <div className="mk-shell">
          <main className="mk-shell__view">
            <header className="mk-shell__header">
              <h2 className="mk-shell__title">{PAGES.find((entry) => entry.value === page)?.label}</h2>
            </header>
          </main>
          <Nav
            navStyle={style}
            accent={accent}
            items={PAGES}
            active={page}
            onSelect={setPage}
            first={
              <button type="button" className="mk-nav__button mk-nav__button--first">
                <span className="avatar">R</span>
                <span className="mk-nav__name">React</span>
              </button>
            }
            actions={
              <button type="button" className="mk-nav__button mk-nav__button--action">
                <span className="mk-icon mk-nav__icon">apps</span>
                <span className="mk-nav__name">Opciones</span>
              </button>
            }
          />
        </div>
      </div>
    </div>
  );
}
