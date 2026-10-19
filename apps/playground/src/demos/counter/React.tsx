import { useState } from 'react';
import { AnimatedNumber } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const [total, setTotal] = useState(1280);
  return (
    <div className="demo-stack">
      <p className="big-number">
        <AnimatedNumber value={total} format={(n) => `$${Math.round(n).toLocaleString('es')}`} />
      </p>
      <div className="row">
        <button type="button" className="mk-button" onClick={() => setTotal((t) => t + 250)}>
          + 250
        </button>
        <button type="button" className="mk-button mk-button--tonal" onClick={() => setTotal((t) => Math.max(0, t - 500))}>
          − 500
        </button>
      </div>
    </div>
  );
}
