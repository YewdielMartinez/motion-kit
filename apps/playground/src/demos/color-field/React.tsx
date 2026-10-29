import { useState } from 'react';
import { luminance, parseColor } from '@yewdiel21/motion-kit';
import { ColorField } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [color, setColor] = useState('#0ea5e9');
  const parsed = parseColor(color);
  const ink = parsed && luminance(parsed) > 0.45 ? '#111111' : '#ffffff';
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <ColorField value={color} onChange={setColor} format="hsl" label="Color de la marca" />
        <div style={{ padding: '1.25rem', borderRadius: 12, background: color, color: ink }}>
          <strong>Tarjeta de bienvenida</strong>
          <p style={{ margin: '0.25rem 0 0' }}>Escribe hex, rgb() o hsl() y pulsa Enter.</p>
        </div>
      </article>
    </div>
  );
}
