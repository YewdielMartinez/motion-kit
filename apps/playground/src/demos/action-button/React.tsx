import { useRef, useState, type ButtonHTMLAttributes } from 'react';
import { useActionButton } from '@yewdiel21/motion-kit/react';
import type { ActionButtonVariant } from '@yewdiel21/motion-kit';
import './demo.css';

function Action({ variant = 'primary', toggle, onPressedChange, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ActionButtonVariant; toggle?: boolean; onPressedChange?: (value: boolean) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useActionButton(ref, { variant, toggle, onPressedChange });
  return <button {...props} ref={ref} type="button" className="mk-action-button" />;
}
export default function Demo() {
  const [count, setCount] = useState(1);
  const [message, setMessage] = useState('Una sombra firme. Un gesto pequeño.');
  return <div className="action-demo">
    <p className="action-demo__eyebrow">01 / Press, sink, repeat</p>
    <h2>A little<br />weight to it.</h2>
    <div className="action-demo__row">
      <Action onClick={() => setMessage('Listo. El botón vuelve a su sitio.')}>Start something ↗</Action>
      <Action variant="secondary" onClick={() => setMessage('El secundario invierte tinta y papel.')}>Take a look</Action>
      <Action variant="icon" toggle aria-label="Guardar favorito" onPressedChange={pressed => setMessage(pressed ? 'Guardado en favoritos.' : 'Favorito eliminado.')}>✳</Action>
    </div>
    <div className="action-demo__divider" />
    <div className="action-demo__row">
      <div className="action-demo__counter" aria-label="Cantidad">
        <Action variant="stepper" aria-label="Restar" disabled={count === 1} onClick={() => setCount(value => Math.max(1, value - 1))}>−</Action>
        <output aria-live="polite">{count}</output>
        <Action variant="stepper" aria-label="Sumar" disabled={count === 9} onClick={() => setCount(value => Math.min(9, value + 1))}>+</Action>
      </div>
      <Action variant="film" onClick={() => setMessage('La etiqueta rueda; el nombre accesible se conserva.')}><span data-mk-action-label="">Watch the story ↗</span></Action>
    </div>
    <p className="action-demo__status" role="status">{message}</p>
  </div>;
}
