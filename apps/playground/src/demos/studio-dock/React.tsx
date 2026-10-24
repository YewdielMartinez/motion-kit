import { useRef } from 'react';
import { StudioDock } from '@yewdiel21/motion-kit/react';
import type { StudioDockInstance } from '@yewdiel21/motion-kit';

export default function Demo() {
  const instance = useRef<StudioDockInstance | null>(null);
  return <div className="demo-stack"><div style={{ width: '100%', minHeight: 780, display: 'grid', alignContent: 'end', justifyItems: 'center', padding: 24, background: 'var(--mk-surface)', borderRadius: 24 }}>
    <StudioDock instanceRef={instance}>
      <div className="mk-studio-dock__bar"><a href="#react-studio" className="mk-studio-dock__brand">ST</a><span className="mk-studio-dock__label">El estudio</span><button type="button" className="mk-studio-dock__toggle" data-mk-studio-toggle aria-label="Abrir navegación"><span aria-hidden="true">+</span></button></div>
      <section className="mk-studio-dock__panel" data-mk-studio-panel hidden>
        <div data-mk-studio-view="menu"><div className="mk-studio-dock__grid"><a href="#react-work" className="mk-studio-dock__tile">Work<small>Proyectos seleccionados</small></a><a href="#react-studio" className="mk-studio-dock__tile">Studio<small>Nuestro equipo</small></a></div>
          <div className="mk-studio-dock__reel"><span>Ideas en movimiento</span><button type="button" data-mk-studio-to="reel" aria-label="Ver secuencia">▶</button></div>
          <div className="mk-studio-dock__slide-track"><span>Desliza o pulsa para contactar</span><button type="button" data-mk-studio-slide aria-label="Abrir contacto">✉</button></div>
          <div className="mk-studio-dock__pages" data-mk-studio-pages><div className="mk-studio-dock__page" data-mk-studio-page><a href="#react-updates" className="mk-studio-dock__tile">Updates<small>Noticias</small></a><div className="mk-studio-dock__clock">México<small><time data-mk-studio-timezone="America/Mazatlan">Ahora</time></small></div></div><div className="mk-studio-dock__page" data-mk-studio-page hidden><div className="mk-studio-dock__clock">España<small><time data-mk-studio-timezone="Europe/Madrid">Ahora</time></small></div><a href="#react-archive" className="mk-studio-dock__tile">Archive<small>Más proyectos</small></a></div><div className="mk-studio-dock__pagination"><button type="button" data-mk-studio-page-to="0" aria-label="Página 1">1</button><button type="button" data-mk-studio-page-to="1" aria-label="Página 2">2</button></div></div>
        </div>
        <div className="mk-studio-dock__view" data-mk-studio-view="contact" hidden><h3>Hagamos algo juntos.</h3><a href="mailto:hello@example.com">hello@example.com ↗</a><button type="button" className="mk-button" data-mk-studio-to="menu">Volver</button></div>
        <div className="mk-studio-dock__view" data-mk-studio-view="reel" hidden><div style={{ background: 'var(--mk-accent)', color: 'var(--mk-on-accent)', padding: '64px 16px', borderRadius: 12, fontSize: 44, lineHeight: 1, letterSpacing: '-.06em' }}>Ideas<br />en movimiento.</div><button type="button" className="mk-button" data-mk-studio-to="menu">Volver</button></div>
      </section>
    </StudioDock>
    <div style={{ fontSize: 12, paddingTop: 20 }}><p id="react-work">Work — Proyectos que conectan.</p><p id="react-studio">Studio — Personas e ideas.</p><p id="react-updates">Updates — Lo próximo.</p><p id="react-archive">Archive — Una colección en evolución.</p></div>
  </div><p className="out">StudioDock + instanceRef · contenido propio dentro del panel · fixed opt-in.</p></div>;
}
