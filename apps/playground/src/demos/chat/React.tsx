import { useRef, useState } from 'react';
import { Chat, ChatBackground } from '@yewdiel21/motion-kit/react';

interface Line {
  id: number;
  role: 'user' | 'assistant' | 'system';
  text: string;
}

const ANSWERS = ['Anotado en tu lista de hoy.', 'Tienes 2 tareas con fecha para mañana.', 'Hecho: la moví al proyecto «Casa».'];

export default function Demo() {
  const [lines, setLines] = useState<Line[]>([{ id: 0, role: 'assistant', text: 'Hola desde React. ¿Qué hacemos?' }]);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const next = useRef(1);
  const turn = useRef(0);
  const send = (text: string) => {
    setLines((list) => [...list, { id: next.current++, role: 'user', text }]);
    setPending(true);
    setTimeout(
      () => {
        // The reply and pending=false in the same render: the reply morphs out of "Pensando…".
        setLines((list) => [...list, { id: next.current++, role: 'assistant', text: ANSWERS[turn.current++ % ANSWERS.length]! }]);
        setPending(false);
        if (/borrar/i.test(text)) setConfirming(true);
      },
      200 + Math.random() * 1400,
    );
  };
  return (
    <div className="demo-stack">
      <div className="chat-box">
        <Chat.Root onSend={send}>
          <ChatBackground />
          <Chat.Messages pending={pending}>
            {lines.map((line) => (
              <Chat.Message key={line.id} role={line.role}>
                {line.text}
              </Chat.Message>
            ))}
          </Chat.Messages>
          {confirming ? (
            <Chat.Confirm>
              <span>¿Borro la tarea seleccionada?</span>{' '}
              <button type="button" className="mk-button mk-button--primary" onClick={() => setConfirming(false)}>
                Borrar
              </button>{' '}
              <button type="button" className="mk-button mk-button--text" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </Chat.Confirm>
          ) : null}
          <Chat.Composer />
        </Chat.Root>
      </div>
    </div>
  );
}
