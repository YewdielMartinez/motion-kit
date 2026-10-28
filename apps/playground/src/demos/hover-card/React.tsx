import { useState } from 'react';
import { HoverCard, LinkPreview } from '@yewdiel21/motion-kit/react';
import { THUMBS } from '../_shared/thumbs';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ui-demo" style={{ padding: '3rem 0 16rem' }}>
      <p className="demo-label">La vista previa conserva el foco del contenido · {open ? 'abierta' : 'cerrada'}</p>
      <div className="ui-row" style={{ justifyContent: 'space-between' }}>
        <HoverCard trigger="Conoce el estudio ↗" placement="bottom" panelLabel="Vista previa del estudio" onOpenChange={setOpen}>
          <span style={{ fontSize: '2rem' }} aria-hidden="true">
            ◒
          </span>
          <h3 style={{ margin: '.75rem 0' }}>Motion, with care.</h3>
          <p>Abre al enfocar, permite entrar al panel con Tab y cierra con Escape.</p>
          <button type="button" className="mk-button mk-button--text">
            Explorar el equipo →
          </button>
        </HoverCard>
        <HoverCard trigger="Junto al borde" placement="top" panelLabel="Panel desplazado">
          <h3 style={{ margin: '0 0 .5rem' }}>Dentro de la pantalla</h3>
          <p>El panel se aparta del borde derecho y, si no cabe arriba, se abre debajo.</p>
        </HoverCard>
      </div>
      <p className="ui-meta" style={{ fontSize: '1rem', lineHeight: 1.6 }}>
        Compuesto con Link Preview: abre la{' '}
        <LinkPreview variant="hover" placement="bottom" label="ficha de la gráfica" url="/chart" title="Gráficas sin motor canvas" description="Línea, área y barras apiladas en SVG con tabla accesible." siteName="motion-kit" image={THUMBS.sun} /> y vuelve aquí.
      </p>
    </div>
  );
}
