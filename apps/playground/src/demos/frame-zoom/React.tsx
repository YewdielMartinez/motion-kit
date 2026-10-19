import { useRef, useState } from 'react';
import { useFrameZoom } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const zoom = useFrameZoom(ref, { scroll: false });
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
            zoom.current?.seek(value);
          }}
        />
      </label>
      <div className="zoom-frame" ref={ref}>
        <div className="photo-fill alt">
          <span>React</span>
        </div>
      </div>
    </div>
  );
}
