import { useState } from 'react';
import { luminance, parseColor } from '@yewdiel21/motion-kit';
import { ColorPicker } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const SWATCHES = ['#111111', '#ef4444', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];

export default function Demo() {
  const [color, setColor] = useState('#22c55e');
  const parsed = parseColor(color);
  const ink = parsed && luminance(parsed) > 0.45 ? '#111111' : '#ffffff';
  return (
    <div className="ui-demo">
      <article className="ui-card" style={{ justifyItems: 'start' }}>
        <div className="ui-row">
          <span className="ui-pill" style={{ background: color, color: ink }}>
            Cliente VIP
          </span>
          <p className="ui-meta">
            Valor: <code>{color}</code>
          </p>
        </div>
        <ColorPicker inline alpha value={color} swatches={SWATCHES} onInput={setColor} label="Color de la etiqueta" />
      </article>
    </div>
  );
}
