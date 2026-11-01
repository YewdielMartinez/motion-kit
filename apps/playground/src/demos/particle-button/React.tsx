import { useState } from 'react';
import { ParticleButton } from '@yewdiel21/motion-kit/react';
import './demo.css';
export default function Demo() {
  const [done, setDone] = useState(0);
  return <div className="particle-demo">
    <p>Tu primer prototipo</p><h3>Un paso más cerca.</h3>
    <div className="particle-demo__steps" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} data-done={String(i < done)}>{i < done ? '✓' : i + 1}</span>)}</div>
    <ParticleButton label="Completar un paso ↗" disabled={done === 3} onAction={() => setDone((n) => Math.min(3, n + 1))} />
    <p aria-live="polite">{done} de 3 pasos completados</p>
    <button className="particle-demo__reset" type="button" onClick={() => setDone(0)}>Empezar de nuevo</button>
  </div>;
}
