import { useRef, useState } from 'react';
import {
  pileLayers,
  pileStyle,
  useCurvedCarousel,
  useFitText,
  useFlow,
  usePile,
  usePop,
  useRadialMenu,
  useSpringCards,
  useStretchFooter,
  useWords,
} from '@yewdielmartinez/motion-kit/react';
import { placeholder, PROJECTS } from '../lib/placeholder';
import './demo.css';

/** `style` attribute string from pileStyle() → React style object. */
const styleObject = (css: string) =>
  Object.fromEntries(css.split(';').map((pair) => pair.split(':') as [string, string])) as React.CSSProperties;

function SpringCards() {
  const ref = useRef<HTMLDivElement>(null);
  useSpringCards(ref);
  return (
    <div ref={ref} className="cards" data-mk="spring-cards">
      {PROJECTS.slice(0, 4).map((label, i) => (
        <div key={label} className="card" data-mk-card>
          <div className="mk-card__shadow" />
          <img src={placeholder(label, i)} alt="" />
        </div>
      ))}
    </div>
  );
}

function Carousel() {
  const ref = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const carousel = useCurvedCarousel(ref, { onSelect: (i) => setSelected(PROJECTS[i]!) });
  return (
    <div>
      <div ref={ref} className="carousel" data-mk="curved-carousel" tabIndex={0} aria-roledescription="carousel" aria-label="Proyectos">
        {PROJECTS.map((label, i) => (
          <button key={label} type="button" className="slide" data-mk-slide>
            <span className="mk-carousel__media">
              <img src={placeholder(label, i)} alt="" />
            </span>
            <span className="mk-carousel__title">{label}</span>
          </button>
        ))}
      </div>
      <p className="out">
        {selected ? `Seleccionado: ${selected}` : 'Arrastra o pulsa una slide'} ·{' '}
        <button type="button" onClick={() => carousel.current?.next()}>
          siguiente →
        </button>
      </p>
    </div>
  );
}

function Pile({ label, index }: { label: string; index: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  usePile(ref);
  const [back] = pileLayers(2, index);
  return (
    <button ref={ref} type="button" className="mk-pile" data-mk="pile">
      <span className="mk-pile__stack">
        <span className="mk-pile__layer" style={styleObject(pileStyle(back!))}>
          <span className="mk-pile__media">
            <span className="mk-pile__shadow" />
            <span className="mk-pile__plate" />
          </span>
        </span>
        <span className="mk-pile__layer">
          <span className="mk-pile__media">
            <span className="mk-pile__shadow" />
            <img src={placeholder(label, index)} alt="" />
          </span>
        </span>
      </span>
      <span className="pile-caption">
        <span>{label}</span>
        <span className="muted">2026</span>
      </span>
    </button>
  );
}

function Words() {
  const heading = useRef<HTMLHeadingElement>(null);
  const letters = useRef<HTMLParagraphElement>(null);
  useWords(heading);
  useWords(letters, { by: 'chars' });
  return (
    <div>
      <h2 ref={heading} className="lead" data-mk="words">
        Selected <span className="muted">work.</span>
      </h2>
      <p ref={letters} className="lead" data-mk="words" style={{ marginTop: '2rem' }}>
        Portfolio
      </p>
    </div>
  );
}

function Flow() {
  const ref = useRef<HTMLDivElement>(null);
  useFlow(ref);
  return (
    <div ref={ref} className="paragraphs" data-mk="flow">
      <p>Los hijos caen desde arriba, desenfocados.</p>
      <p>Cada uno 50 ms después del anterior.</p>
      <p>Medio segundo con la curva flowSoft de Stepbro.</p>
      <p>Con movimiento reducido aparecen sin animar.</p>
    </div>
  );
}

function Pop() {
  const ref = useRef<HTMLImageElement>(null);
  usePop(ref);
  return <img ref={ref} className="photo" data-mk="pop" src={placeholder('Pop', 2, 600, 600)} alt="Ejemplo" />;
}

function FitText() {
  const ref = useRef<HTMLSpanElement>(null);
  useFitText(ref);
  useWords(ref, { by: 'chars', trigger: 'load' });
  return (
    <h1 className="fit-host">
      <span ref={ref} data-mk="fit-text words">
        Portfolio
      </span>
    </h1>
  );
}

function RadialMenu() {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useRadialMenu(ref, { onToggle: setOpen });
  return (
    <div className="radial-box">
      <p className="out" style={{ paddingTop: '1rem' }}>{open ? 'Abierto (Esc para cerrar)' : 'Cerrado'}</p>
      <div ref={ref} className="radial mk-radial" data-mk="radial-menu">
        <button type="button" className="dot" data-mk-item aria-label="Modo oscuro">☾</button>
        <button type="button" className="dot" data-mk-item aria-label="Idioma">ES</button>
        <button type="button" className="dot" data-mk-item aria-label="Favorito">★</button>
        <button type="button" className="dot big" data-mk-toggle aria-label="Ajustes">◐</button>
      </div>
    </div>
  );
}

function Pills() {
  return (
    <div className="pills">
      <button type="button" className="mk-pill">Enviar mensaje</button>
      <a className="mk-stretch" href="#">GitHub</a>
      <a className="mk-stretch" href="#">LinkedIn</a>
    </div>
  );
}

export function StretchFooterPage() {
  const footer = useRef<HTMLElement>(null);
  const phantom = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  useStretchFooter(footer, { phantomRef: phantom });
  useFitText(title);
  return (
    <>
      <main className="page">
        <h1 className="lead">stretch-footer <span className="muted">· React</span></h1>
        {['Uno', 'Dos', 'Tres'].map((label) => (
          <section key={label}>
            <p className="lead">{label}</p>
          </section>
        ))}
      </main>
      <div ref={phantom} data-mk-phantom aria-hidden="true" />
      <footer ref={footer} className="footer" data-mk="stretch-footer">
        <p ref={title} data-mk-footer-title data-mk="fit-text">
          Contacto
        </p>
        <ul>
          <li><a className="mk-stretch" href="#">Email</a></li>
          <li><a className="mk-stretch" href="#">GitHub</a></li>
        </ul>
      </footer>
    </>
  );
}

export default function ReactDemo({ name }: { name: string }) {
  switch (name) {
    case 'spring-cards':
      return <SpringCards />;
    case 'curved-carousel':
      return <Carousel />;
    case 'pile':
      return (
        <div className="piles">
          {PROJECTS.slice(0, 4).map((label, i) => (
            <Pile key={label} label={label} index={i} />
          ))}
        </div>
      );
    case 'words':
      return <Words />;
    case 'flow':
      return <Flow />;
    case 'pop':
      return <Pop />;
    case 'fit-text':
      return <FitText />;
    case 'radial-menu':
      return <RadialMenu />;
    case 'pill':
      return <Pills />;
    default:
      return null;
  }
}
