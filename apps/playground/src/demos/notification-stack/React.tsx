import { useRef, useState } from 'react';
import { NotificationStack, Select } from '@yewdiel21/motion-kit/react';
import { press, type NotificationStackDirection, type NotificationStackInstance, type NotificationStackItem } from '@yewdiel21/motion-kit';
import './demo.css';

const initial: NotificationStackItem[] = [
  { id: 'invite', title: 'Tu equipo está listo', description: 'Ana se unió a Espacio personal.', duration: 0, action: { label: 'Ver equipo' } },
  { id: 'saved', title: 'Cambios guardados', description: 'Todo está sincronizado.', tone: 'success', duration: 0 },
];
const directions = [{ value: 'down', label: 'Hacia abajo' }, { value: 'up', label: 'Hacia arriba' }, { value: 'side', label: 'Hacia el lado' }];
const notes: Record<NotificationStackDirection, string> = { down: 'La pila se abre hacia abajo.', up: 'La pila crece hacia arriba desde su base.', side: 'La pila se reparte hacia el lado; desliza para ver más.' };
export default function Demo() {
  const stack = useRef<NotificationStackInstance | null>(null);
  const [direction, setDirection] = useState<NotificationStackDirection>('down');
  const serial = useRef(0);
  const [message, setMessage] = useState('Toca la pila para abrirla. El tiempo se pausa al tocarla con el puntero o entrar con Tab.');
  return <article className="surface-demo notification-demo" data-direction={direction}>
    <header><p className="surface-demo__eyebrow">Sin perder el contexto</p><h3>Un lugar para las novedades</h3></header>
    <div className="surface-demo__controls">
      <button type="button" className="surface-demo__button" onClick={(event) => {
        press(event.currentTarget);
        stack.current?.push({ id: `new-${++serial.current}`, title: 'Una nueva versión', description: 'El archivo ya está listo para revisar.', duration: 6500, action: { label: 'Revisar' } });
        setMessage('Este aviso se retira en 6,5 s. Pasa el puntero o dale foco para pausarlo.');
      }}>+ Añadir aviso</button>
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); stack.current?.clear(); setMessage('Bandeja vacía. Añade un aviso para empezar de nuevo.'); }}>Limpiar</button>
      <button type="button" className="surface-demo__button" onClick={(event) => { press(event.currentTarget); stack.current?.setOptions({ items: initial }); setMessage('Tus novedades están de vuelta.'); }}>Restaurar</button>
      <Select className="notification-demo__direction" label="Abrir hacia" options={directions} value={direction} onChange={(next) => { setDirection(next as NotificationStackDirection); setMessage(notes[next as NotificationStackDirection]); }} />
    </div>
    <div className="notification-demo__slot"><NotificationStack items={initial} direction={direction} instanceRef={stack} onAction={() => setMessage('Vista abierta en esta demostración.')} onDismiss={() => {}} /></div>
    <p className="surface-demo__hint" role="status">{message}</p>
  </article>;
}
