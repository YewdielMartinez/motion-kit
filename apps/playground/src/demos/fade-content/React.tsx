import { useRef, type MouseEvent } from 'react';
import { FadeContent, ScrollArea } from '@yewdiel21/motion-kit/react';
import { press, type FadeContentInstance, type FadeContentOptions, type ScrollAreaInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { NOTES } from './data';
import '../_shared/ui-demo.css';
import './demo.css';

const num = (value: unknown) => (typeof value === 'number' ? value : undefined);

export default function Demo() {
  const c = useCustomize();
  const fade = useRef<FadeContentInstance | null>(null);
  const area = useRef<ScrollAreaInstance | null>(null);
  const trigger = c.trigger as FadeContentOptions['trigger'];

  const replay = (event: MouseEvent<HTMLButtonElement>) => {
    press(event.currentTarget);
    area.current?.scrollTo({ top: 0 }, { animate: false });
    fade.current?.reset();
    // Only trigger="view" comes back by itself, when the observer reports what shows.
    if (trigger === 'load' || trigger === 'manual') fade.current?.play();
  };

  return (
    <div className="ui-demo">
      <article className="ui-card fc-card">
        <header className="fc-head">
          <div>
            <h3>Notas de la versión</h3>
            <p className="ui-meta">Desplázate: cada bloque entra al aparecer.</p>
          </div>
          <button type="button" className="mk-button mk-button--tonal mk-button--sm" onClick={replay}>
            <span className="mk-icon">replay</span>Repetir
          </button>
        </header>
        <ScrollArea className="fc-scroll" label="Notas de la versión" axis="y" instanceRef={area}>
          <FadeContent
            data-customize-target=""
            className="fc-list"
            instanceRef={fade}
            scrollRoot="[data-mk-scroll-viewport]"
            blur={num(c.blur)}
            duration={num(c.duration)}
            delay={num(c.delay)}
            threshold={num(c.threshold)}
            initialOpacity={num(c.initialOpacity)}
            rise={num(c.rise)}
            stagger={num(c.stagger)}
            once={typeof c.once === 'boolean' ? c.once : undefined}
            ease={typeof c.ease === 'string' ? c.ease : undefined}
            trigger={trigger}
          >
            {NOTES.map((note) => (
              <section key={note.title} className="fc-note" data-mk-fade-item="">
                <span className="mk-icon" aria-hidden="true">
                  {note.icon}
                </span>
                <h4>{note.title}</h4>
                <p>{note.text}</p>
              </section>
            ))}
          </FadeContent>
        </ScrollArea>
      </article>
    </div>
  );
}
