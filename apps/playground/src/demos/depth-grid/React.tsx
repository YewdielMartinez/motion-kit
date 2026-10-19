import { useRef, useState } from 'react';
import { useDepthGrid } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const grid = useDepthGrid(ref, { scroll: false });
  return (
    <div className="demo-stack">
      <label className="row">
        <span>seek()</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={progress}
          onChange={(event) => {
            const value = Number(event.target.value);
            setProgress(value);
            grid.current?.seek(value);
          }}
        />
      </label>
      <div className="depth-grid" ref={ref}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="depth-tile" style={{ ['--hue' as string]: (i * 41) % 360 }}>
            {i + 1}
          </div>
        ))}
      </div>
    </div>
  );
}
