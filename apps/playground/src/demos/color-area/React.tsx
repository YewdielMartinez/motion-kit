import { useState } from 'react';
import { ColorArea } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const PRESETS = [
  ['Rojo', '#ef4444'],
  ['Verde', '#22c55e'],
  ['Azul', '#3b82f6'],
] as const;

export default function Demo() {
  const [color, setColor] = useState('#a855f7');
  return (
    <div className="ui-demo">
      <article className="ui-card" style={{ paddingTop: '3.5rem' }}>
        <ColorArea value={color} onInput={setColor} label="Color de fondo" />
        <div className="ui-row">
          {PRESETS.map(([name, value]) => (
            <button key={value} type="button" className="ui-pill" aria-pressed={color === value} onClick={() => setColor(value)}>
              {name}
            </button>
          ))}
        </div>
        <p className="ui-meta">
          Valor: <code>{color}</code>
        </p>
      </article>
    </div>
  );
}
