import { useState } from 'react';
import { CreditCard } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [state, setState] = useState({ brand: 'unknown', complete: false, valid: false });
  const [paid, setPaid] = useState(false);
  return (
    <form
      className="ui-card ui-form"
      style={{ justifyItems: 'center' }}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setPaid(true);
      }}
    >
      <CreditCard onChange={setState} labels={{ name: 'Nombre en la tarjeta' }} />
      <div className="ui-row" style={{ width: 'min(100%, 22rem)', justifyContent: 'space-between' }}>
        <span className="ui-pill ui-pill--outline">{state.brand === 'unknown' ? 'Sin marca' : state.brand.toUpperCase()}</span>
        <button type="submit" className="mk-button" disabled={!state.valid}>
          {paid ? 'Pagado ✓' : 'Suscribirme · 9 €/mes'}
        </button>
      </div>
      <p className="ui-out" aria-live="polite">
        {paid ? 'Simulado: ningún dato sale del navegador.' : state.valid ? 'Todo correcto' : 'Prueba 5555 5555 5555 4444 o una Amex 3782 822463 10005'}
      </p>
    </form>
  );
}
