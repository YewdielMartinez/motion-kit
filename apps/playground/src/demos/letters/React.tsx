import { useRef } from 'react';
import { useLetters } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const blink = useRef<HTMLSpanElement>(null);
  const scale = useRef<HTMLSpanElement>(null);
  const letters = useLetters(blink, { effect: 'blink', colors: ['var(--md-sys-color-primary-container)', 'var(--md-sys-color-tertiary-container)'] });
  useLetters(scale, { effect: 'scale' });
  return (
    <div className="demo-stack">
      <p className="lead-type">
        <span ref={blink}>Colores del tema</span> · <span ref={scale}>Rebote</span>
      </p>
      <button type="button" className="mk-button" onClick={() => letters.current?.play()}>
        Parpadear
      </button>
    </div>
  );
}
