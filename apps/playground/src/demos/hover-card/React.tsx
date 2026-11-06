import { HoverCard, LinkPreview } from '@yewdiel21/motion-kit/react';
import { THUMBS } from '../_shared/thumbs';
import '../_shared/ui-demo.css';

export default function Demo() {
  return (
    <div className="ui-demo" style={{ padding: '3rem 0 16rem' }}>
      <p className="demo-label">Hover, foco o tap · Escape para cerrar · el panel cambia de lado y se aparta de los bordes</p>
      <div className="ui-row" style={{ justifyContent: 'space-between' }}>
        <HoverCard trigger="Conoce el estudio ↗" placement="top" panelLabel="Vista previa del estudio">
          <span style={{ fontSize: '2rem' }} aria-hidden="true">
            ◒
          </span>
          <h3 style={{ margin: '.75rem 0' }}>Motion, with care.</h3>
          <p>Pide arriba, pero si no cabe se abre debajo. Puedes entrar al panel con el puntero o con Tab.</p>
          <button type="button" className="mk-button mk-button--text" style={{ marginTop: '1rem' }}>
            Explorar el equipo →
          </button>
        </HoverCard>
        <HoverCard trigger="Junto al borde" placement="bottom" panelLabel="Panel desplazado">
          <h3 style={{ margin: '0 0 .5rem' }}>Dentro de la pantalla</h3>
          <p>El disparador está a la derecha: el panel se desplaza hacia dentro en lugar de cortarse.</p>
        </HoverCard>
      </div>
      <p className="ui-meta" style={{ fontSize: '1rem', lineHeight: 1.6 }}>
        Compuesto con Link Preview: lee la{' '}
        <LinkPreview variant="hover" placement="bottom" label="guía de diálogos" url="/dialog" title="Diálogos que nacen de su botón" description="Morph desde el control, foco nativo y retorno al cerrar." siteName="motion-kit" image={THUMBS.grid} />{' '}
        antes de empezar.
      </p>
    </div>
  );
}
