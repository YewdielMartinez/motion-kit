import { useRef } from 'react';
import { useCascade } from '@yewdiel21/motion-kit/react';

const ROWS = [
  ['Festival', 'Docaviv'],
  ['Award', 'National Competition'],
];

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  const cascade = useCascade(ref, { trigger: 'manual' });
  return (
    <div className="demo-stack">
      <section className="credits" ref={ref}>
        <hr data-mk-cascade="rule" />
        {ROWS.map(([label, value]) => (
          <div key={label} className="credits__row">
            <p data-mk-cascade="fade">{label}</p>
            <span className="clip">
              <span data-mk-cascade="rise">{value}</span>
            </span>
          </div>
        ))}
        <hr data-mk-cascade="rule" />
      </section>
      <div className="row">
        <button type="button" className="mk-button mk-button--primary" onClick={() => cascade.current?.play()}>
          play()
        </button>
        <button type="button" className="mk-button" onClick={() => cascade.current?.reset()}>
          reset()
        </button>
      </div>
    </div>
  );
}
