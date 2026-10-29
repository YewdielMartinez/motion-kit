import { useState } from 'react';
import { luminance, parseColor } from '@yewdiel21/motion-kit';
import { ColorSlider } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [color, setColor] = useState('#f59e0b');
  const parsed = parseColor(color);
  const ink = parsed && luminance(parsed) > 0.45 ? '#111111' : '#ffffff';
  return (
    <div className="ui-demo">
      <article className="ui-card" style={{ paddingTop: '3.5rem' }}>
        <ColorSlider channel="hue" value={color} onInput={setColor} />
        <ColorSlider channel="lightness" value={color} onInput={setColor} />
        <ColorSlider channel="saturation" value={color} onInput={setColor} />
        <div className="ui-row">
          <span style={{ display: 'grid', placeItems: 'center', width: '4rem', height: '3rem', borderRadius: 12, background: color, color: ink, fontWeight: 600 }}>Aa</span>
          <code>{color}</code>
        </div>
      </article>
    </div>
  );
}
