import { useRef, useState } from 'react';
import { Frost, animate, confetti, leave } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const card = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(['Uno', 'Dos', 'Tres']);
  return (
    <div className="demo-stack">
      <div className="fx-card" ref={card}>
        React: animate(ref.current, …)
      </div>
      <div className="row">
        <button type="button" className="mk-button mk-button--tonal" onClick={() => card.current && animate(card.current, 'shake')}>
          shake
        </button>
        <button type="button" className="mk-button mk-button--tonal" onClick={() => card.current && animate(card.current, 'highlight')}>
          highlight
        </button>
        <button type="button" className="mk-button mk-button--primary" onClick={(event) => confetti(event.currentTarget)}>
          Confeti
        </button>
      </div>
      <ul className="fx-rows">
        {rows.map((row) => (
          <li key={row}>
            <span>{row}</span>
            <button
              type="button"
              className="mk-button mk-button--text"
              onClick={async (event) => {
                const item = event.currentTarget.closest('li')!;
                // React owns the list: animate, keep the node, then drop it from state.
                await leave(item, 'out', { remove: false });
                setRows((list) => list.filter((entry) => entry !== row));
              }}
            >
              Quitar
            </button>
          </li>
        ))}
      </ul>
      <div className="fx-scroll">
        {Array.from({ length: 10 }, (_, i) => (
          <p key={i} className="fx-line">
            Línea {i + 1}
          </p>
        ))}
        <Frost height={80} strength={1.5} />
      </div>
    </div>
  );
}
