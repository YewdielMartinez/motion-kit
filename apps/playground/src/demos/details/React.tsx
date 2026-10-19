import { useRef } from 'react';
import { useDetails } from '@yewdiel21/motion-kit/react';

const FAQ = [
  ['¿Qué anima?', 'La altura hasta el contenido y su opacidad, 0.32 s con la curva signature.'],
  ['¿Y el chevron?', 'Un [data-mk-chevron] dentro del summary gira 180° en 0.25 s.'],
];

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  useDetails(ref);
  return (
    <section ref={ref} className="details-demo">
      {FAQ.map(([q, a]) => (
        <details key={q}>
          <summary>
            {q} <span className="mk-icon" data-mk-chevron>expand_more</span>
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </section>
  );
}
