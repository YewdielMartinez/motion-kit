import { useRef } from 'react';
import { NotFound } from '@yewdiel21/motion-kit/react';
import type { NotFoundInstance } from '@yewdiel21/motion-kit';
import './demo.css';
export default function Demo() {
  const missing = useRef<NotFoundInstance>(null);
  return <div className="not-found-demo">
    <NotFound homeHref="/" instanceRef={missing} />
    <button className="not-found-demo__replay" type="button" onClick={() => missing.current?.replay()}>Repetir entrada ↺</button>
  </div>;
}
