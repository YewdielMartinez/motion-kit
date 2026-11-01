import { useRef, useState } from 'react';
import { HandwritingText } from '@yewdiel21/motion-kit/react';
import type { HandwritingTextInstance } from '@yewdiel21/motion-kit';
import './demo.css';
export default function Demo() {
  const [text, setText] = useState('Make it move.');
  const drawing = useRef<HandwritingTextInstance>(null);
  return <div className="handwriting-demo">
    <p>Una idea empieza con un trazo</p>
    <div className="handwriting-demo__line"><HandwritingText text={text} instanceRef={drawing} /></div>
    <div className="handwriting-demo__tools">
      <label>Tu mensaje<input value={text} maxLength={64} onChange={(event) => setText(event.target.value)} /></label>
      <button type="button" onClick={() => drawing.current?.replay()}>Repetir trazo ↺</button>
    </div>
  </div>;
}
