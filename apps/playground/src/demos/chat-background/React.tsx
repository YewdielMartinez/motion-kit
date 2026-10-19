import { useState } from 'react';
import { ChatBackground } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const [energy, setEnergy] = useState(0.3);
  const [scale, setScale] = useState(1);
  return (
    <div className="demo-stack">
      <div className="bg-box">
        <ChatBackground energy={energy} scale={scale} />
        <p className="bg-box__label">
          Energía <strong>{energy.toFixed(2)}</strong> · escala <strong>{scale.toFixed(1)}</strong>
        </p>
      </div>
      <label className="row">
        <span>Energía</span>
        <input type="range" min={0} max={1.6} step={0.01} value={energy} onChange={(event) => setEnergy(Number(event.target.value))} />
      </label>
      <label className="row">
        <span>Escala</span>
        <input type="range" min={0.6} max={1.8} step={0.1} value={scale} onChange={(event) => setScale(Number(event.target.value))} />
      </label>
    </div>
  );
}
