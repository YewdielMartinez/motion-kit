import { useRef, useState } from 'react';
import { CreditCard } from '@yewdiel21/motion-kit/react';
import { press, type CreditCardInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';
import './demo.css';

const TESTS = [
  { brand: 'visa', label: 'Visa', number: '4242 4242 4242 4242' },
  { brand: 'mastercard', label: 'Mastercard', number: '5555 5555 5555 4444' },
  { brand: 'amex', label: 'Amex', number: '3782 822463 10005' },
  { brand: 'discover', label: 'Discover', number: '6011 1111 1111 1117' },
] as const;

const NAMES: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover' };

export default function Demo() {
  const c = useCustomize();
  const card = useRef<CreditCardInstance | null>(null);
  const [state, setState] = useState({ brand: 'unknown', complete: false, valid: false });
  const [paid, setPaid] = useState(false);
  const message = paid
    ? 'Pago simulado: ningún dato sale del navegador.'
    : state.valid
      ? 'Todo correcto: ya puedes pagar.'
      : state.complete
        ? 'Revisa los datos marcados.'
        : state.brand !== 'unknown'
          ? `${NAMES[state.brand]} detectada. Completa titular, caducidad (MM/AA) y CVC.`
          : 'Elige un número de prueba o escribe el tuyo.';
  return (
    <form
      className="ui-card card-demo"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (state.valid) setPaid(true);
      }}
    >
      <CreditCard
        data-customize-target=""
        instanceRef={card}
        labels={{ name: 'Nombre en la tarjeta' }}
        tilt={c.tilt !== false}
        morph={c.morph !== false}
        waveDuration={c.waveDuration as number | undefined}
        cardWidth={c.cardWidth as number | undefined}
        radius={c.radius as number | undefined}
        textColor={c.textColor as string | undefined}
        onChange={(next) => {
          setState(next);
          setPaid(false);
        }}
      />
      <div className="card-demo__bar">
        <div className="card-demo__tests" role="group" aria-label="Números de prueba">
          {TESTS.map((test) => (
            <button
              key={test.brand}
              type="button"
              className="mk-chip mk-chip--filter"
              aria-pressed={state.brand === test.brand}
              onClick={(event) => {
                press(event.currentTarget);
                card.current?.setValues({ number: test.number });
              }}
            >
              {test.label}
              <span className="card-demo__last4">{test.number.slice(-4)}</span>
            </button>
          ))}
        </div>
        <button type="submit" className="mk-button mk-button--primary card-demo__pay" disabled={!state.valid} onClick={(event) => press(event.currentTarget)}>
          {paid ? 'Pagado' : 'Pagar 49,00 €'}
        </button>
      </div>
      <p className="card-demo__out" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
