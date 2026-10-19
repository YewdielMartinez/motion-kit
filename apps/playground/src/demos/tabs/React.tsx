import { useRef, useState } from 'react';
import { useTabs } from '@yewdiel21/motion-kit/react';

const VIEWS = ['Día', 'Semana', 'Mes', 'Año'];

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(VIEWS[0]);
  useTabs(ref, { onSelect: (index) => setView(VIEWS[index]) });
  return (
    <div className="demo-stack">
      <div ref={ref} className="mk-segmented" data-mk="tabs">
        {VIEWS.map((label, i) => (
          <button key={label} type="button" data-mk-tab aria-selected={i === 0 ? 'true' : undefined}>
            {label}
          </button>
        ))}
        <span data-mk-indicator />
      </div>
      <p className="out">Vista: {view}</p>
    </div>
  );
}
