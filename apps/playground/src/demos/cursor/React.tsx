import { useEffect, useState } from 'react';
import { Cursor } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  // The chip lives once per page: in the Comparar view the Vanilla column already mounts it.
  const [ownChip, setOwnChip] = useState(false);
  useEffect(() => {
    setOwnChip(!document.querySelector('mk-cursor:not([variant=dot])'));
  }, []);
  return (
    <div className="demo-stack">
      {ownChip && <Cursor />}
      <div className="cursor-cards">
        <a href="#p1" className="cursor-card" data-mk-cursor="View project" data-mk-cursor-shape="circle">
          Panel de detalles
        </a>
        <button type="button" className="cursor-card light" data-mk-cursor="Copiar email" data-mk-cursor-icon="content_copy">
          Copiar email
        </button>
        <div className="cursor-card dark" data-mk-cursor="Bloqueado" data-mk-cursor-icon="block">
          Proyecto privado
        </div>
      </div>
      <section className="cursor-zone" id="cursor-zone">
        <Cursor variant="dot" text="Scroll" arrows="y" />
        <p data-mk-cursor="Drag">cursor · dot: el círculo sustituye al cursor. Presiona.</p>
        <a href="#" className="mk-button mk-button--tonal" data-mk-cursor-hide>
          Aquí se oculta
        </a>
      </section>
      <p className="out">chip: sobre las tarjetas, resorte 800/35, tinta según el fondo. dot: lerp .2, al presionar encoge a .7 y entran las flechas.</p>
    </div>
  );
}
