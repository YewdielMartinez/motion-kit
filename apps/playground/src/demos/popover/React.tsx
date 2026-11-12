import { useRef, useState, type KeyboardEvent } from 'react';
import { Popover } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';
import './demo.css';

const PEOPLE = ['Ana Ruiz', 'Andrés Gil', 'Beatriz Soto', 'Carlos Peña', 'Diana Mora', 'Lucía Fernández', 'Martín Vega'];
const MENTION = /(?:^|\s)@([\p{L}]*)$/u;
const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

/** A comment field: typing "@" opens a non-modal popover of people; the caret never leaves the field. */
function Mentions() {
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [term, setTerm] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const matches = term === null ? [] : PEOPLE.filter((name) => name.toLocaleLowerCase('es').split(' ').some((part) => part.startsWith(term)));
  const open = term !== null;

  const follow = (value: string, caret: number) => {
    setText(value);
    const found = MENTION.exec(value.slice(0, caret));
    setTerm(found ? found[1]!.toLocaleLowerCase('es') : null);
    setActive(0);
  };
  const pick = (name: string) => {
    const input = field.current!;
    const caret = input.selectionStart ?? text.length;
    const before = text.slice(0, caret).replace(/@[\p{L}]*$/u, `@${name} `);
    setText(before + text.slice(caret));
    setTerm(null);
    requestAnimationFrame(() => input.setSelectionRange(before.length, before.length));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open || !matches.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index + (event.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      pick(matches[active]!);
    }
  };

  return (
    <article className="ui-card">
      <h3>Comentario</h3>
      <Popover
        className="mention-host"
        panelClassName="mention-panel"
        label="Personas"
        modal={false}
        placement="bottom-start"
        open={open}
        onOpenChange={(value) => !value && setTerm(null)}
        trigger={
          <input
            ref={field}
            className="mention-field"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="mention-list-react"
            aria-activedescendant={open && matches.length ? `mention-react-${active}` : undefined}
            aria-label="Comentario"
            placeholder="Escribe @ para mencionar a alguien"
            autoComplete="off"
            value={text}
            onChange={(event) => follow(event.target.value, event.target.selectionStart ?? event.target.value.length)}
            onKeyDown={onKeyDown}
          />
        }
      >
        {/* The caret stays in the field: pressing an option does not take the focus. */}
        <div id="mention-list-react" role="listbox" aria-label="Personas" onMouseDown={(event) => event.preventDefault()}>
          {matches.length ? (
            matches.map((name, index) => (
              <button key={name} id={`mention-react-${index}`} type="button" role="option" tabIndex={-1} aria-selected={index === active} className="mention-option" onClick={() => pick(name)}>
                <span className="mention-option__avatar">{initials(name)}</span>
                {name}
              </button>
            ))
          ) : (
            <p className="mention-empty">Nadie con ese nombre</p>
          )}
        </div>
      </Popover>
      <p className="ui-meta">Flechas para moverte, Intro o Tab para elegir, Escape para cerrar.</p>
    </article>
  );
}

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('Disponible');
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div className="ui-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3>Lucía Fernández</h3>
            <p className="ui-meta">{status}</p>
          </div>
          <Popover
            open={open}
            onOpenChange={setOpen}
            label="Tu estado"
            placement="bottom-end"
            trigger={
              <button type="button" className="ui-pill" aria-label="Cambiar estado">
                LF
              </button>
            }
          >
            <strong>Tu estado</strong>
            <div style={{ display: 'grid', gap: '0.4rem' }}>
              {['Disponible', 'En una reunión', 'No molestar'].map((option) => (
                <button key={option} type="button" className="ui-pill" aria-pressed={status === option} data-mk-close="" onClick={() => setStatus(option)}>
                  {option}
                </button>
              ))}
            </div>
          </Popover>
        </div>
      </article>
      <Mentions />
    </div>
  );
}
