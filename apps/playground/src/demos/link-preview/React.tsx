import { useState } from 'react';
import { LinkPreview } from '@yewdiel21/motion-kit/react';
import { THUMBS } from '../_shared/thumbs';
import '../_shared/ui-demo.css';

const RESOURCES = [
  { url: '/attachment', title: 'Adjuntos con progreso', description: 'Arrastra, valida y sube archivos; la app informa el avance.', image: THUMBS.sun, siteName: 'motion-kit' },
  { url: '/questionnaire', title: 'Cuestionarios por pasos', description: 'Validación por paso, foco en el primer error y respuestas que se conservan.', image: THUMBS.grid, siteName: 'motion-kit' },
  { url: 'javascript:alert(1)', title: 'Enlace rechazado', description: 'Un esquema no permitido deja la tarjeta sin enlace.', image: '', siteName: 'ejemplo' },
];

export default function Demo() {
  const [index, setIndex] = useState(0);
  const resource = RESOURCES[index]!;
  return (
    <div className="ui-demo">
      <div className="ui-row" role="group" aria-label="Recurso">
        {RESOURCES.map((item, i) => (
          <button key={item.title} type="button" className="ui-pill" aria-pressed={index === i} onClick={() => setIndex(i)}>
            {item.title}
          </button>
        ))}
      </div>
      <LinkPreview {...resource} />
      <p className="ui-meta" style={{ fontSize: '1rem', lineHeight: 1.6 }}>
        Señala, enfoca o toca{' '}
        <LinkPreview variant="hover" label="este enlace" url="/hover-card" title="Hover card" description="Vista previa no modal que no se sale de la pantalla." image={THUMBS.curves} siteName="motion-kit" placement="bottom" /> para ver su
        tarjeta.
      </p>
    </div>
  );
}
