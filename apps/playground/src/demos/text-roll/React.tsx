import { useRef } from 'react';
import { useTextRoll } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLHeadingElement>(null);
  const roll = useTextRoll(ref, { trigger: 'manual' });
  return (
    <div className="demo-stack">
      <h2 className="big-type roll-title" ref={ref}>
        Siena Film
      </h2>
      <button type="button" className="mk-button mk-button--primary" onClick={() => roll.current?.play()}>
        play()
      </button>
    </div>
  );
}
