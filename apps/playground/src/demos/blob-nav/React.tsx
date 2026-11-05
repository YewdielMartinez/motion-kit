import { useLayoutEffect, useRef, useState } from 'react';
import { BlobNav } from '@yewdiel21/motion-kit/react';
import { blurIn, rollDigits } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { SECTIONS, RANGES, pad } from './content';
import '../_shared/ui-demo.css';
import './demo.css';

const num = (value: unknown) => (typeof value === 'number' ? value : undefined);
const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
const distances = (value: unknown) => {
  if (typeof value !== 'string') return undefined;
  const list = value.split(',').map((part) => Number(part.trim())).filter(Number.isFinite);
  return list.length === 2 ? list : undefined;
};

export default function Demo() {
  const custom = useCustomize();
  const [section, setSection] = useState(0);
  const [range, setRange] = useState(1);
  const previous = useRef({ section: 0, range: 1 });
  const hero = useRef<HTMLElement>(null);
  const index = useRef<HTMLSpanElement>(null);
  const figure = useRef<HTMLElement>(null);

  // The hero follows the nav: the number rolls, the texts rise out of the blur.
  useLayoutEffect(() => {
    const before = previous.current.section;
    if (before === section || !hero.current) return;
    previous.current.section = section;
    rollDigits(index.current, pad(section), section > before ? 1 : -1);
    blurIn(hero.current.querySelectorAll('[data-hero-anim]'), { from: 'rise', stagger: 0.04 });
  }, [section]);
  useLayoutEffect(() => {
    const before = previous.current.range;
    if (before === range) return;
    previous.current.range = range;
    rollDigits(figure.current, RANGES[range]!.visits, range > before ? 1 : -1);
  }, [range]);

  const current = SECTIONS[section]!;
  const colors = str(custom.colors);
  return (
    <div className="blobnav-demo">
      <article className="blobnav-site" data-customize-target>
        <BlobNav
          aria-label="Principal"
          items={SECTIONS.map(({ label }) => ({ label }))}
          onChange={(next) => setSection(next)}
          mode={custom.mode === 'tabs' ? 'tabs' : 'nav'}
          initialActive={num(custom.initialActive)}
          particleCount={num(custom.particleCount)}
          particleDistances={distances(custom.particleDistances)}
          particleR={num(custom.particleR)}
          animationTime={num(custom.animationTime)}
          timeVariance={num(custom.timeVariance)}
          gooStrength={num(custom.gooStrength)}
          colors={colors ? [colors] : undefined}
          blobColor={str(custom.blobColor)}
          textColor={str(custom.textColor)}
          activeTextColor={str(custom.activeTextColor)}
          barColor={str(custom.barColor)}
          height={num(custom.height)}
        />
        <section className="blobnav-hero" aria-live="polite" ref={hero}>
          <p className="blobnav-hero__eyebrow">
            <span ref={index}>{pad(0)}</span>
            <span>·</span>
            <span data-hero-anim key={`l${section}`}>{current.label}</span>
          </p>
          <h3 data-hero-anim key={`t${section}`}>{current.title}</h3>
          <p className="blobnav-hero__copy" data-hero-anim key={`c${section}`}>
            {current.copy}
          </p>
          <ul className="blobnav-hero__chips">
            {current.chips.map((chip) => (
              <li data-hero-anim key={`${section}-${chip}`}>
                {chip}
              </li>
            ))}
          </ul>
        </section>
      </article>

      <article className="ui-card blobnav-compact">
        <div className="blobnav-compact__figure">
          <span className="blobnav-compact__label">Visitas · {RANGES[range]!.label.toLowerCase()}</span>
          <strong ref={figure}>{RANGES[1].visits}</strong>
        </div>
        <BlobNav
          mode="tabs"
          aria-label="Periodo"
          items={RANGES.map(({ label }) => ({ label }))}
          initialActive={1}
          particleCount={9}
          particleDistances={[54, 6]}
          animationTime={520}
          onChange={(next) => setRange(next)}
        />
        <p className="ui-meta">Pestañas: elige con las flechas, Inicio y Fin.</p>
      </article>
    </div>
  );
}
