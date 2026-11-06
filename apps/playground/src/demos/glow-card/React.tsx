import { useLayoutEffect, useRef, useState } from 'react';
import { GlowCard } from '@yewdiel21/motion-kit/react';
import { press, rollDigits } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { PERIODS, PLANS, START_PERIOD, START_PLAN, STATS, type Plan, type Stat } from './data';
import './demo.css';

function Pick({ plan, chosen, onPick }: { plan: Plan; chosen: boolean; onPick: (value: string) => void }) {
  return (
    <button
      type="button"
      className={`mk-button mk-button--sm glow-demo__pick ${chosen ? 'mk-button--primary' : 'mk-button--tonal'}`}
      aria-pressed={chosen}
      aria-label={`Elegir ${plan.name}`}
      onClick={(event) => {
        press(event.currentTarget);
        onPick(plan.value);
      }}
    >
      {chosen ? 'Elegido' : 'Elegir'}
    </button>
  );
}

function Figure({ stat, period, onNext }: { stat: Stat; period: number; onNext: () => void }) {
  const figure = useRef<HTMLSpanElement>(null);
  // rollDigits owns this text after the first paint: React keeps rendering the first value.
  const first = useRef(stat.figures[period]).current;
  const previous = useRef(period);
  useLayoutEffect(() => {
    if (previous.current === period) return;
    rollDigits(figure.current, stat.figures[period]!, period > previous.current ? 1 : -1);
    previous.current = period;
  }, [period, stat]);
  return (
    <GlowCard as="button" className="glow-demo__stat" onClick={(event) => { press(event.currentTarget.querySelector('.glow-demo__figure')); onNext(); }}>
      <span className="glow-demo__eyebrow">{stat.label}</span>
      <span className="glow-demo__figure" ref={figure}>{first}</span>
      <span className="glow-demo__period"><span className="mk-icon" aria-hidden="true">schedule</span>{PERIODS[period]}</span>
      <span className="mk-sr-only">Cambiar periodo</span>
    </GlowCard>
  );
}

export default function Demo() {
  const c = useCustomize();
  const [plan, setPlan] = useState(START_PLAN);
  const [period, setPeriod] = useState(START_PERIOD);
  const [main, ...compact] = PLANS;
  const next = () => setPeriod((value) => (value + 1) % PERIODS.length);
  return (
    <div className="glow-demo">
      <GlowCard
        group
        data-customize-target=""
        className="glow-demo__grid"
        glowColor={c.glowColor as string | undefined}
        size={c.size as number | undefined}
        intensity={c.intensity as number | undefined}
        borderWidth={c.borderWidth as number | undefined}
        radius={c.radius as number | undefined}
        proximity={(c.proximity as number) ?? 160}
        fill={(c.fill as boolean) ?? true}
        background={c.background as string | undefined}
        lineColor={c.lineColor as string | undefined}
      >
        <GlowCard as="article" className="glow-demo__main" aria-label={`Plan ${main!.name}`}>
          <p className="glow-demo__eyebrow">{main!.name}<span className="glow-demo__tag" hidden={plan !== main!.value}>Tu plan</span></p>
          <p className="glow-demo__price">{main!.price}</p>
          <p className="glow-demo__note">{main!.note}</p>
          <ul className="glow-demo__list">
            {main!.features!.map((feature) => <li key={feature}><span className="mk-icon" aria-hidden="true">check</span>{feature}</li>)}
          </ul>
          <Pick plan={main!} chosen={plan === main!.value} onPick={setPlan} />
        </GlowCard>
        {STATS.map((stat) => <Figure key={stat.value} stat={stat} period={period} onNext={next} />)}
        {compact.map((item) => (
          <GlowCard as="article" key={item.value} className="glow-demo__row" aria-label={`Plan ${item.name}`}>
            <span className="glow-demo__compact"><strong>{item.name} · {item.price}</strong><span>{item.note}</span></span>
            <Pick plan={item} chosen={plan === item.value} onPick={setPlan} />
          </GlowCard>
        ))}
      </GlowCard>
    </div>
  );
}
