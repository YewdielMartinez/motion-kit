import { useRef, useState } from 'react';
import { FlipGroup } from '@yewdiel21/motion-kit/react';

const START = ['Diseñar el diálogo', 'Portar los toasts', 'Revisar temas', 'Probar en móvil', 'Publicar 0.2'].map((label, i) => ({
  id: `r${i}`,
  label,
}));

export default function Demo() {
  const ref = useRef<HTMLUListElement>(null);
  const [items, setItems] = useState(START);
  return (
    <div className="demo-stack">
      <FlipGroup root={ref} signature={items.map((item) => item.id).join()}>
        <ul ref={ref} className="flip-list">
          {items.map((item) => (
            <li key={item.id} data-flip-id={item.id}>
              {item.label}
            </li>
          ))}
        </ul>
      </FlipGroup>
      <div className="row">
        <button type="button" className="mk-button" onClick={() => setItems((list) => [...list].sort(() => Math.random() - 0.5))}>
          Mezclar
        </button>
        <button type="button" className="mk-button mk-button--tonal" onClick={() => setItems((list) => [list[list.length - 1]!, ...list.slice(0, -1)])}>
          Último arriba
        </button>
        <button type="button" className="mk-button mk-button--tonal" onClick={() => setItems((list) => [...list].reverse())}>
          Invertir
        </button>
      </div>
    </div>
  );
}
