import { useState } from 'react';
import { ContextMenu } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

interface Note {
  id: number;
  title: string;
  pinned: boolean;
}

export default function Demo() {
  const [notes, setNotes] = useState<Note[]>([
    { id: 1, title: 'Ideas para el lanzamiento', pinned: true },
    { id: 2, title: 'Lista de proveedores', pinned: false },
    { id: 3, title: 'Notas de la reunión', pinned: false },
  ]);
  const [log, setLog] = useState('Clic derecho o pulsación larga sobre una nota');
  const act = (note: Note, value: string) => {
    if (value === 'pin') setNotes((list) => list.map((item) => (item.id === note.id ? { ...item, pinned: !item.pinned } : item)));
    if (value === 'duplicate') setNotes((list) => [...list, { id: Date.now(), title: `${note.title} (copia)`, pinned: false }]);
    if (value === 'delete') setNotes((list) => list.filter((item) => item.id !== note.id));
    setLog(`${value === 'pin' ? (note.pinned ? 'Desfijada' : 'Fijada') : value === 'duplicate' ? 'Duplicada' : 'Eliminada'}: ${note.title}`);
  };
  const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  return (
    <div className="ui-demo">
      <div className="ui-tiles">
        {sorted.map((note) => (
          <ContextMenu
            key={note.id}
            className="ui-tile"
            role="group"
            aria-label={note.title}
            label={`Acciones de ${note.title}`}
            onSelect={(value) => act(note, value)}
            menu={
              <>
                <ContextMenu.Item value="pin">
                  <span className="mk-icon">push_pin</span>
                  {note.pinned ? 'Desfijar' : 'Fijar arriba'}
                </ContextMenu.Item>
                <ContextMenu.Item value="duplicate">
                  <span className="mk-icon">content_copy</span>Duplicar
                </ContextMenu.Item>
                <ContextMenu.Separator />
                <ContextMenu.Item value="delete" disabled={notes.length <= 1}>
                  <span className="mk-icon">delete</span>Eliminar
                </ContextMenu.Item>
              </>
            }
          >
            <span className="ui-meta">{note.pinned ? 'Fijada' : 'Nota'}</span>
            <strong>{note.title}</strong>
          </ContextMenu>
        ))}
      </div>
      <p className="ui-out" aria-live="polite">
        {log}
      </p>
    </div>
  );
}
