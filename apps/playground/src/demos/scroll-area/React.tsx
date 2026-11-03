import { useRef, useState } from 'react';
import { ScrollArea, Select } from '@yewdiel21/motion-kit/react';
import { rollDigits, type ScrollAreaInstance, type ScrollAreaVisibility } from '@yewdiel21/motion-kit';
import { NOTES, STRIP, VISIBILITY } from './notes';
import './demo.css';

const sections = NOTES.map(({ id, title }) => ({ value: id, label: title }));

export default function Demo() {
  const area = useRef<ScrollAreaInstance | null>(null);
  const read = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const [visibility, setVisibility] = useState<ScrollAreaVisibility>('hover');
  const [fade, setFade] = useState(true);
  const [backToTop, setBackToTop] = useState(true);
  const [section, setSection] = useState('');
  const [message, setMessage] = useState<string>(VISIBILITY[0].note);

  const goTo = (id: string) => {
    setSection(id);
    const view = area.current?.viewport;
    const target = view?.querySelector<HTMLElement>(`[data-note="${id}"]`);
    if (!view || !target) return;
    const top = target.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop - 16;
    area.current?.scrollTo({ top });
    setMessage(`Deslizando hasta «${NOTES.find((note) => note.id === id)?.title}». Gira la rueda para cortarlo.`);
  };

  return (
    <article className="surface-demo scroll-demo">
      <header className="scroll-demo__top">
        <div>
          <p className="surface-demo__eyebrow">Notas de la versión</p>
          <h3>Una barra que se ve cuando hace falta</h3>
        </div>
        <p className="scroll-demo__read" aria-hidden="true">
          Leído{' '}
          <span ref={read} className="scroll-demo__value">
            0 %
          </span>
        </p>
      </header>
      <div className="surface-demo__controls scroll-demo__controls">
        <Select
          className="scroll-demo__select"
          label="Mostrar barras"
          options={VISIBILITY.map(({ value, label }) => ({ value, label }))}
          value={visibility}
          onChange={(next) => {
            setVisibility(next as ScrollAreaVisibility);
            setMessage(VISIBILITY.find((option) => option.value === next)?.note ?? '');
          }}
        />
        <Select className="scroll-demo__select" label="Ir a" placeholder="Ir a una sección" options={sections} value={section} onChange={goTo} />
        <div className="scroll-demo__toggles">
          <label className="scroll-demo__switch">
            <input type="checkbox" role="switch" className="mk-switch" checked={fade} onChange={(event) => setFade(event.currentTarget.checked)} />
            Fundidos
          </label>
          <label className="scroll-demo__switch">
            <input type="checkbox" role="switch" className="mk-switch" checked={backToTop} onChange={(event) => setBackToTop(event.currentTarget.checked)} />
            Volver arriba
          </label>
        </div>
      </div>
      <ScrollArea
        className="scroll-demo__area"
        label="Notas de la versión"
        visibility={visibility}
        fade={fade}
        backToTop={backToTop}
        instanceRef={area}
        onScroll={({ y }) => {
          const value = Math.round(y * 20) * 5;
          if (value === shown.current) return;
          rollDigits(read.current, `${value} %`, value > shown.current ? 1 : -1);
          shown.current = value;
        }}
      >
        <div className="scroll-demo__notes">
          {NOTES.map((note) => (
            <section key={note.id} data-note={note.id}>
              <h4>{note.title}</h4>
              <p>{note.text}</p>
              {'strip' in note && (
                <ScrollArea className="scroll-demo__strip" axis="x" label="Componentes con desplazamiento">
                  <div className="scroll-demo__cards">
                    {STRIP.map((card) => (
                      <div key={card.name} className="scroll-demo__card">
                        <strong>{card.name}</strong>
                        <span>{card.note}</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </section>
          ))}
        </div>
      </ScrollArea>
      <p className="surface-demo__hint" role="status">
        {message}
      </p>
    </article>
  );
}
