import { useLayoutEffect, useRef, useState } from 'react';
import { LensPicker, Select } from '@yewdiel21/motion-kit/react';
import { press, rollDigits } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { PROJECTS, FOCALS, SENSORS, angleOf, pad } from './data';
import './demo.css';

/** Text that rolls to its new value; rollDigits owns the node after the first paint. */
function Rolling({ text, direction }: { text: string; direction: 1 | -1 }) {
  const ref = useRef<HTMLSpanElement>(null);
  const first = useRef(text).current;
  useLayoutEffect(() => {
    rollDigits(ref.current, text, direction);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return <span ref={ref}>{first}</span>;
}

export default function Demo() {
  const c = useCustomize();
  const [project, setProject] = useState('sala');
  const [focal, setFocal] = useState('50');
  const [crop, setCrop] = useState('1');
  const position = PROJECTS.findIndex((item) => item.value === project);
  const current = PROJECTS[position];
  const was = useRef(position);
  const direction = position >= was.current ? 1 : -1;
  useLayoutEffect(() => { was.current = position; }, [position]);
  const seen = useRef(50);
  const focalNumber = Number(focal), turning = focalNumber >= seen.current ? 1 : -1;
  useLayoutEffect(() => { seen.current = focalNumber; }, [focalNumber]);
  const equivalent = focalNumber * Number(crop);
  const step = (button: HTMLElement, by: number) => {
    press(button);
    setProject(PROJECTS[Math.min(PROJECTS.length - 1, Math.max(0, position + by))].value);
  };

  return (
    <div className="lens-demo">
      <section className="lens-card" aria-label="Proyectos">
        <LensPicker
          className="lens-card__picker"
          options={PROJECTS}
          value={project}
          onInput={setProject}
          onChange={setProject}
          name="proyecto"
          label="Proyecto"
          side={c.side as 'left' | 'right' | undefined}
          radius={c.radius as number | undefined}
          spread={c.spread as number | undefined}
          visible={c.visible as number | undefined}
          blur={c.blur as number | undefined}
          fade={c.fade as number | undefined}
          ticks={c.ticks as boolean | undefined}
          loop={c.loop as boolean | undefined}
          disabled={c.disabled as boolean | undefined}
          data-customize-target
        />
        <footer className="lens-card__foot">
          <p className="lens-card__count"><b><Rolling text={pad(position + 1)} direction={direction} /></b> / {pad(PROJECTS.length)}</p>
          <p className="lens-card__text"><strong>{current.place}</strong><span>{current.text}</span></p>
          <div className="lens-card__nav">
            <button type="button" className="mk-button mk-button--tonal mk-button--icon" aria-label="Proyecto anterior" onClick={(event) => step(event.currentTarget, -1)}><span className="mk-icon" aria-hidden="true">arrow_upward</span></button>
            <button type="button" className="mk-button mk-button--tonal mk-button--icon" aria-label="Proyecto siguiente" onClick={(event) => step(event.currentTarget, 1)}><span className="mk-icon" aria-hidden="true">arrow_downward</span></button>
          </div>
        </footer>
      </section>

      <section className="lens-card lens-focal" aria-label="Distancia focal">
        <div className="lens-focal__read">
          <h3>Distancia focal</h3>
          <p className="lens-focal__value"><Rolling text={focal} direction={turning} /> <small>mm</small></p>
          <dl className="lens-focal__facts">
            <div><dt>Ángulo de visión</dt><dd><Rolling text={angleOf(equivalent)} direction={turning} />°</dd></div>
            <div><dt>Equivale a</dt><dd><Rolling text={String(Math.round(equivalent))} direction={turning} /> mm</dd></div>
          </dl>
          <Select label="Sensor" options={SENSORS} value={crop} onChange={setCrop} />
        </div>
        <LensPicker className="lens-focal__ring" side="right" spread={13} visible={4} options={FOCALS} value={focal} onInput={setFocal} onChange={setFocal} name="focal" label="Distancia focal" />
      </section>
    </div>
  );
}
