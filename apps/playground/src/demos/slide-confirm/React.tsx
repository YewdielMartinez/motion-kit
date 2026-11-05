import { useRef, useState } from 'react';
import { SlideConfirm } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';
import './demo.css';

const LINES = [
  ['Auriculares inalámbricos', '899,00'],
  ['Funda de silicona', '150,00'],
  ['Envío exprés', '200,00'],
] as const;
const str = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);
const num = (value: unknown) => (typeof value === 'number' ? value : undefined);

export default function Demo() {
  const c = useCustomize();
  const [failNext, setFailNext] = useState(false);
  const [status, setStatus] = useState<{ text: string; tone?: 'ok' | 'error' }>({ text: 'Pago seguro · 3 artículos' });
  const order = useRef(2041);
  const fail = useRef(failNext);
  fail.current = failNext;

  // A fake payment: 1.4 s, then it resolves (or rejects once when the switch is on).
  const pay = () =>
    new Promise<void>((resolve, reject) => {
      setStatus({ text: 'Contactando con el banco…' });
      setTimeout(() => {
        if (fail.current) {
          setFailNext(false);
          setStatus({ text: 'Tarjeta rechazada · reintenta', tone: 'error' });
          reject(new Error('rechazado'));
        } else {
          order.current += 1;
          setStatus({ text: `Pedido #A-${order.current} confirmado`, tone: 'ok' });
          resolve();
        }
      }, 1400);
    });

  return (
    <div className="ui-demo slide-demo">
      <article className="ui-card slide-demo__card">
        <div className="slide-demo__head">
          <h3>Tu pedido</h3>
          <span className="slide-demo__count">3 artículos</span>
        </div>
        <ul className="slide-demo__lines">
          {LINES.map(([item, price]) => (
            <li key={item}>
              <span>{item}</span>
              <strong>{price}</strong>
            </li>
          ))}
        </ul>
        <div className="slide-demo__total">
          <span>Total</span>
          <strong>
            1.249,00<small>MXN</small>
          </strong>
        </div>
        <SlideConfirm
          data-customize-target=""
          label={str(c.label)}
          loadingLabel={str(c.loadingLabel)}
          successLabel={str(c.successLabel)}
          errorLabel={str(c.errorLabel)}
          threshold={num(c.threshold)}
          resetAfter={num(c.resetAfter) ?? 3200}
          errorDuration={num(c.errorDuration)}
          burst={c.burst !== false}
          disabled={c.disabled === true}
          height={num(c.height)}
          trackColor={str(c.trackColor)}
          fillColor={str(c.fillColor)}
          thumbColor={str(c.thumbColor)}
          iconColor={str(c.iconColor)}
          successColor={str(c.successColor)}
          errorColor={str(c.errorColor)}
          name="pago"
          onConfirm={pay}
          onStateChange={(state) => {
            if (state === 'idle') setStatus((current) => (current.tone === 'error' ? current : { text: 'Pago seguro · 3 artículos' }));
          }}
        />
        <div className="slide-demo__foot">
          <label className="slide-demo__switch">
            <input type="checkbox" role="switch" className="mk-switch" checked={failNext} onChange={(event) => setFailNext(event.target.checked)} />
            Rechazar el próximo pago
          </label>
          <p className="slide-demo__status" data-tone={status.tone}>
            {status.text}
          </p>
        </div>
      </article>
    </div>
  );
}
