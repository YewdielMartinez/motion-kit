import { useRef, useState } from 'react';
import { ScratchCard } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const PRIZES = ['Envío gratis', '2 × 1 en cafés', '10 € de saldo', 'Sigue intentando'];

export default function Demo() {
  const [round, setRound] = useState(0);
  const [progress, setProgress] = useState(0);
  const [won, setWon] = useState(false);
  const prize = useRef(PRIZES[0]!);
  return (
    <div className="ui-demo">
      <ScratchCard
        key={round}
        style={{ maxWidth: '26rem' }}
        coverLabel="Rasca y descubre"
        onProgress={setProgress}
        onReveal={() => setWon(true)}
      >
        <div className="ui-coupon">
          <span className="ui-meta">Ronda {round + 1}</span>
          <strong>{prize.current}</strong>
        </div>
      </ScratchCard>
      <div className="ui-row">
        <button
          type="button"
          className="ui-pill"
          onClick={() => {
            prize.current = PRIZES[(round + 1) % PRIZES.length]!;
            setProgress(0);
            setWon(false);
            setRound((n) => n + 1);
          }}
        >
          Nueva tarjeta
        </button>
        <span className="ui-out" aria-live="polite">
          {won ? `Premio: ${prize.current}` : `Rascado ${Math.round(progress * 100)} %`}
        </span>
      </div>
    </div>
  );
}
