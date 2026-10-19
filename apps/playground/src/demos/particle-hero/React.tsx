import { useRef, useState } from 'react';
import { useParticleHero } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  const [mix, setMix] = useState(0.6);
  const hero = useParticleHero(ref, { words: ['REACT', 'HOOK'], size: 96, color: [1, 0.8, 0.6] });
  return (
    <div className="demo-stack">
      <section className="particle-stage warm" ref={ref}>
        <h2 className="particle-title">useParticleHero</h2>
      </section>
      <div className="row">
        <label className="row">
          <span>setTextureMix({mix.toFixed(2)})</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={mix}
            onChange={(event) => {
              const value = Number(event.target.value);
              setMix(value);
              hero.current?.setTextureMix(value);
            }}
          />
        </label>
        <button type="button" className="mk-button" onClick={() => hero.current?.setTextureMix(null)}>
          ciclo
        </button>
      </div>
    </div>
  );
}
