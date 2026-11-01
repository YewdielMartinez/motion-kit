import { useState } from 'react';
import { BadgeButton } from '@yewdiel21/motion-kit/react';
import './demo.css';
export default function Demo() {
  const [count, setCount] = useState(0);
  return <div className="badge-demo">
    <p>Tu lista de esta sesión</p><h3>Que no se te escape.</h3>
    <div className="badge-demo__notes" aria-hidden="true"><span>≡</span><span>≡</span><span>≡</span></div>
    <BadgeButton label="Añadir pendiente" count={count} onChange={setCount} />
    <p aria-live="polite">{count ? `${count} pendientes en tu lista local.` : 'La lista está vacía.'}</p>
    <div className="badge-demo__tools"><button type="button" onClick={() => setCount((n) => n + 10)}>Añadir 10</button><button type="button" onClick={() => setCount(0)}>Vaciar lista</button></div>
  </div>;
}
