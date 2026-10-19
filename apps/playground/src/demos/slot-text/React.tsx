import { useState } from 'react';
import { SlotText } from '@yewdiel21/motion-kit/react';

const WORDS = ['Tareas', 'Proyectos', 'Semanas', 'Inicio'];

export default function Demo() {
  const [index, setIndex] = useState(0);
  return (
    <div className="demo-stack">
      <p className="slot-big">
        <SlotText text={WORDS[index]!} />
      </p>
      <button type="button" className="mk-button" onClick={() => setIndex((i) => (i + 1) % WORDS.length)}>
        Siguiente
      </button>
    </div>
  );
}
