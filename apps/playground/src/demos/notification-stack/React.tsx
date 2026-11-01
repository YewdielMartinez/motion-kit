import { useRef, useState } from 'react';
import { NotificationStack } from '@yewdiel21/motion-kit/react';
import { press, type NotificationStackInstance, type NotificationStackItem } from '@yewdiel21/motion-kit';
import './demo.css';

const initial: NotificationStackItem[] = [
  { id: 'invite', title: 'Tu equipo está listo', description: 'Ana se unió a Espacio personal.', duration: 0, action: { label: 'Ver equipo' } },
  { id: 'saved', title: 'Cambios guardados', description: 'Todo está sincronizado.', tone: 'success', duration: 0 },
];
export default function Demo() {
  const stack = useRef<NotificationStackInstance | null>(null);
  const serial = useRef(0);
  const [message, setMessage] = useState('Abre la pila. El tiempo se pausa al tocarla con el puntero o entrar con Tab.');
  return <article className="surface-demo notification-demo">
    <header><p className="surface-demo__eyebrow">Sin perder el contexto</p><h3>Un lugar para las novedades</h3></header>
    <div className="surface-demo__controls">
      <button type="button" className="surface-demo__button" onClick={(event) => {
        press(event.currentTarget);
        stack.current?.push({ id: `new-${++serial.current}`, title: 'Una nueva versión', description: 'El archivo ya está listo para revisar.', duration: 6500, action: { label: 'Revisar' } });
        setMessage('Este aviso se retira en 6,5 s. Pasa el puntero o dale foco para pausarlo.');
      }}>+ Añadir aviso</button>
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); stack.current?.clear(); setMessage('Bandeja vacía. Añade un aviso para empezar de nuevo.'); }}>Limpiar</button>
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); stack.current?.setOptions({ items: initial }); setMessage('Tus novedades están de vuelta.'); }}>Restaurar</button>
    </div>
    <div className="notification-demo__slot"><NotificationStack items={initial} instanceRef={stack} onAction={() => setMessage('Vista abierta en esta demostración.')} onDismiss={() => {}} /></div>
    <p className="surface-demo__hint" role="status">{message}</p>
  </article>;
}
