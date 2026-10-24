import { useRef, useState } from 'react';
import { useScrollDock } from '@yewdiel21/motion-kit/react';
import '../_shared/dovv-demo.css';

const SECTIONS = ['Proyectos', 'Proceso', 'Precios'];

export default function Demo() {
  const scroller = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useScrollDock(dock, { scroller: '.dovv-scroller', hideWhen: '#react-dock-footer', onChange: setVisible });
  return (
    <div className="dovv-scroller" ref={scroller}>
      <section><h3>React · useScrollDock</h3><p className="demo-label" aria-live="polite">{visible ? 'Cápsula visible' : 'Cápsula escondida'}</p></section>
      {SECTIONS.map((name) => <section key={name} id={`react-dock-${name}`}><h3>{name}</h3></section>)}
      <footer ref={footer} id="react-dock-footer"><h3>Contacto</h3></footer>
      <nav ref={dock} className="mk-scroll-dock mk-scroll-dock--sticky" aria-label="Navegación rápida">
        {SECTIONS.map((name) => <a key={name} href={`#react-dock-${name}`}>{name}</a>)}
        <a href="#react-dock-footer">Contacto</a>
      </nav>
    </div>
  );
}
