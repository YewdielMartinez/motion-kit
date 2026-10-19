import { useRef } from 'react';
import { useMaskText } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const title = useRef<HTMLHeadingElement>(null);
  const text = useMaskText(title, { trigger: 'manual', by: 'lines' });
  return (
    <div className="demo-stack">
      <h2 className="big-type" ref={title}>
        Double chair, light fixture, holed table
      </h2>
      <div className="row">
        <button type="button" className="mk-button mk-button--primary" onClick={() => text.current?.play()}>
          play()
        </button>
        <button type="button" className="mk-button" onClick={() => text.current?.hide()}>
          hide()
        </button>
      </div>
    </div>
  );
}
