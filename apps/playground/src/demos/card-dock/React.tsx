import { useRef } from 'react';
import { useCardDock } from '@yewdiel21/motion-kit/react';

const CARDS = [
  ['Uno', 'one'],
  ['Dos', 'vad'],
  ['Tres', 'yo'],
];

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const dock = useCardDock(ref, { intro: 0 });
  return (
    <div className="demo-stack">
      <div className="dock-stage light">
        <div className="row">
          <button type="button" className="mk-button mk-button--primary" onClick={() => dock.current?.expand()}>
            expand()
          </button>
          <button type="button" className="mk-button" onClick={() => dock.current?.collapse()}>
            collapse()
          </button>
        </div>
        <div className="mk-card-dock" ref={ref} role="list" aria-label="Productos">
          {CARDS.map(([name, shape]) => (
            <div key={shape} className="mk-card-dock__item" role="listitem">
              <a className="mk-card-dock__card" href={`#${shape}`} aria-label={name}>
                <span className={`dock-figure ${shape}`} />
              </a>
              <span className="mk-card-dock__title" aria-hidden="true">
                {name}
              </span>
            </div>
          ))}
          <span className="mk-card-dock__cta" aria-hidden="true">
            Ver
          </span>
        </div>
      </div>
      <p className="out">useCardDock(ref, {'{ intro: 0 }'}): sin presentación de carga.</p>
    </div>
  );
}
