import { useEffect, useRef, useState } from 'react';
import { BranchNav } from '@yewdiel21/motion-kit/react';
import { blurIn, press, type BranchNavInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { DOCS, ORDER, PAGES, SETTINGS, labelOf, sectionOf } from './data';
import '../_shared/ui-demo.css';
import './demo.css';

const num = (value: unknown) => (typeof value === 'number' ? value : undefined);
const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

export default function Demo() {
  const c = useCustomize();
  const docs = useRef<BranchNavInstance | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState('instalacion');
  const [log, setLog] = useState('Pulsa una sección para plegarla.');
  const [setting, setSetting] = useState('miembros');
  const [open, setOpen] = useState<number[]>([1]);

  const at = ORDER.findIndex((entry) => entry.value === active);
  const previous = ORDER[at - 1];
  const next = ORDER[at + 1];

  // The page swaps its title and text out of a blur, like a new route.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = page.current;
    if (el) blurIn(el.querySelectorAll('[data-swap]'), { from: 'soft', stagger: 0.04, duration: 0.4 });
  }, [active]);

  const go = (value: string | undefined, button: HTMLElement) => {
    if (!value) return;
    press(button);
    docs.current?.select(value, true);
  };

  const shared = {
    color: str(c.color),
    accentColor: str(c.accentColor),
    lineColor: str(c.lineColor),
    width: num(c.width),
    rowHeight: num(c.rowHeight),
    indent: num(c.indent),
    trunk: num(c.trunk),
    radius: num(c.radius),
    lineWidth: num(c.lineWidth),
    fontSize: num(c.fontSize),
    drawDuration: num(c.drawDuration),
    foldDuration: num(c.foldDuration),
  };

  return (
    <div className="ui-demo bn-demo">
      <article className="ui-card bn-window">
        <BranchNav
          data-customize-target=""
          label="Documentación"
          items={DOCS}
          defaultOpen={typeof c.defaultOpen === 'number' ? c.defaultOpen : [0, 1]}
          defaultActive={str(c.defaultActive) ?? 'instalacion'}
          instanceRef={docs}
          onSelect={(value) => setActive(value)}
          onToggle={(index, isOpen) => setLog(`${DOCS[index]?.label} ${isOpen ? 'desplegado' : 'plegado'}`)}
          {...shared}
        />
        <div className="bn-page" ref={page} aria-live="polite">
          <p className="bn-crumb" data-swap>
            <span className="mk-icon" aria-hidden="true">
              description
            </span>
            {sectionOf(DOCS, active)}
          </p>
          <h3 className="bn-title" data-swap>
            {labelOf(DOCS, active)}
          </h3>
          <p className="bn-text" data-swap>
            {PAGES[active]}
          </p>
          <div className="bn-skeleton" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="bn-pager">
            <button type="button" className="mk-button mk-button--tonal mk-button--sm" disabled={!previous} onClick={(event) => go(previous?.value, event.currentTarget)}>
              <span className="mk-icon">arrow_back</span>
              <span>{previous?.label ?? 'Anterior'}</span>
            </button>
            <button type="button" className="mk-button mk-button--tonal mk-button--sm" disabled={!next} onClick={(event) => go(next?.value, event.currentTarget)}>
              <span>{next?.label ?? 'Siguiente'}</span>
              <span className="mk-icon">arrow_forward</span>
            </button>
          </div>
          <p className="bn-log">{log}</p>
        </div>
      </article>

      <article className="ui-card bn-settings">
        <BranchNav
          label="Ajustes"
          items={SETTINGS}
          defaultOpen={1}
          defaultActive="miembros"
          onSelect={setSetting}
          onToggle={(index, isOpen) => setOpen((all) => (isOpen ? [...all, index].sort() : all.filter((i) => i !== index)))}
          {...shared}
        />
        <dl className="bn-readout" aria-live="polite">
          <dt>Sección</dt>
          <dd>{sectionOf(SETTINGS, setting)}</dd>
          <dt>Página</dt>
          <dd>{labelOf(SETTINGS, setting)}</dd>
          <dt>Abiertas</dt>
          <dd>{open.length ? open.map((i) => SETTINGS[i]?.label).join(', ') : 'Ninguna'}</dd>
        </dl>
      </article>
    </div>
  );
}
