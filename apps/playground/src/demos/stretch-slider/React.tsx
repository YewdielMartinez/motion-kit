import { useState, type CSSProperties } from 'react';
import { StretchSlider } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';
import './demo.css';

const BARS = [0.35, 0.62, 1, 0.78, 0.46];
const percent = (n: number) => `${n} %`;
const str = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);
const num = (value: unknown) => (typeof value === 'number' ? value : undefined);

export default function Demo() {
  const c = useCustomize();
  const [volume, setVolume] = useState(40);
  const [brightness, setBrightness] = useState(70);
  const [text, setText] = useState(100);
  return (
    <div className="ui-demo stretch-demo">
      <article className="ui-card stretch-demo__card">
        <div className="stretch-demo__head">
          <h3>Ajustes rápidos</h3>
          <p className="ui-meta">Arrastra más allá de un extremo: la pista se estira y vuelve con resorte.</p>
        </div>
        <div className="stretch-demo__rows">
          <div className="stretch-demo__row">
            <span className="stretch-demo__label">Volumen</span>
            <StretchSlider
              data-customize-target=""
              label="Volumen"
              name="volumen"
              leftIcon={typeof c.leftIcon === 'string' ? c.leftIcon : 'volume_mute'}
              rightIcon={typeof c.rightIcon === 'string' ? c.rightIcon : 'volume_up'}
              defaultValue={40}
              min={num(c.min)}
              max={num(c.max)}
              step={num(c.step)}
              isStepped={c.isStepped === true}
              stepSize={num(c.stepSize)}
              maxOverflow={num(c.maxOverflow)}
              showValue={c.showValue !== false}
              valuePosition={c.valuePosition === 'top' ? 'top' : 'side'}
              disabled={c.disabled === true}
              trackColor={str(c.trackColor)}
              fillColor={str(c.fillColor)}
              iconColor={str(c.iconColor)}
              height={num(c.height)}
              activeHeight={num(c.activeHeight)}
              onChange={setVolume}
            />
          </div>
          <div className="stretch-demo__row">
            <span className="stretch-demo__label">Brillo</span>
            <StretchSlider label="Brillo" name="brillo" leftIcon="brightness_low" rightIcon="brightness_high" min={10} defaultValue={70} formatValue={percent} onChange={setBrightness} />
          </div>
          <div className="stretch-demo__row">
            <span className="stretch-demo__label">Tamaño del texto</span>
            <StretchSlider label="Tamaño del texto" name="texto" leftIcon="text_decrease" rightIcon="text_increase" min={80} max={160} isStepped stepSize={10} defaultValue={100} formatValue={percent} onChange={setText} />
          </div>
        </div>
        <div className="stretch-demo__preview" style={{ filter: `brightness(${(0.35 + (brightness / 100) * 0.75).toFixed(3)})` }} aria-hidden="true">
          <span className="stretch-demo__bars">
            {BARS.map((bar, i) => (
              <span key={i} style={{ scale: `1 ${Math.max(0.1, (bar * volume) / 100).toFixed(3)}`, opacity: volume ? 1 : 0.35 } as CSSProperties} />
            ))}
          </span>
          <p className="stretch-demo__sample" style={{ fontSize: `${text / 100}rem` }}>
            Aa · Vista previa <small>{volume ? `vol. ${volume}` : 'silencio'}</small>
          </p>
        </div>
      </article>
    </div>
  );
}
