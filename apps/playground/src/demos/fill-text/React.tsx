import { useRef } from 'react';
import { useFillText } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLParagraphElement>(null);
  useFillText(ref);
  return (
    <div className="demo-stack">
      <div className="scroll-gap" />
      <p className="fill-demo" ref={ref}>
        React: el mismo relleno con useFillText(ref), sin opciones.
      </p>
      <div className="scroll-gap" />
    </div>
  );
}
