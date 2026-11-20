import { useState } from 'react';
import { Dialog, RadioGroup } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import './demo.css';

type TravelMode = 'words' | 'chars' | 'fade' | 'none';

const MODES = [
  { value: 'words', label: 'Palabras' },
  { value: 'chars', label: 'Letras' },
  { value: 'fade', label: 'Fundido' },
  { value: 'none', label: 'Bloque' },
];

const CONTACTS = [
  { id: 'sara', initials: 'SN', name: 'Sara Núñez', role: 'Cardiología', next: 'Mar 10:30', room: 'Consulta 4' },
  { id: 'mateo', initials: 'MR', name: 'Mateo Rivas', role: 'Pediatría', next: 'Jue 16:00', room: 'Consulta 2' },
  { id: 'lucia', initials: 'LO', name: 'Lucía Ortega', role: 'Medicina familiar', next: 'Vie 09:15', room: 'Consulta 1' },
];

export default function Demo() {
  const [saved, setSaved] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<TravelMode>('words');
  const [contact, setContact] = useState(CONTACTS[0]!);
  const c = useCustomize();
  // The avatar is a shape: it cross-fades in every mode but the plain block.
  const avatarShared = mode === 'none' ? undefined : 'contacto-avatar';
  return (
    <div className="demo-stack">
      <Dialog.Root onOpenChange={(open) => open && setSaved(null)} labels={{ close: (c.closeLabel as string) || undefined }}>
        <Dialog.Trigger className="mk-button mk-button--primary">
          <span className="mk-icon">add</span>Nueva tarea
        </Dialog.Trigger>
        <Dialog.Content data-customize-target="" size={(c.size as 'sm' | 'md' | 'lg' | 'xl') ?? 'md'} dividers={Boolean(c.dividers)}>
          <Dialog.Header>
            <div>
              <Dialog.Title>Nueva tarea</Dialog.Title>
              <Dialog.Description>React · Dialog.Root / Trigger / Content</Dialog.Description>
            </div>
            <Dialog.Actions>
              <Dialog.Close />
            </Dialog.Actions>
          </Dialog.Header>
          <Dialog.Body>
            <label className="mk-field">
              <span className="mk-field__label">Título</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Revisar temas" />
            </label>
          </Dialog.Body>
          <Dialog.Footer>
            <button type="button" className="mk-button mk-button--text" data-mk-close>
              Cancelar
            </button>
            <button type="button" className="mk-button mk-button--primary" data-mk-close onClick={() => setSaved(name || 'Sin título')}>
              Guardar
            </button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>

      <Dialog.Root variant="liquid">
        <Dialog.Trigger className="mk-button mk-button--tonal">Líquido</Dialog.Trigger>
        <Dialog.Content size="sm">
          <Dialog.Header>
            <Dialog.Title>Líquido</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
          <Dialog.Body>
            <p className="muted">El mismo motor, desde React.</p>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root variant="sheet">
        <Dialog.Trigger className="mk-button mk-button--outlined">Sheet</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Pixel Satellite SOS</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
          <Dialog.Body>
            <p className="muted">Desde React: variant=&quot;sheet&quot;.</p>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
      <div className="contact-demo">
        <div className="contact-demo__head">
          <span className="contact-demo__label">Fichas: el nombre y el cargo viajan al diálogo</span>
          <RadioGroup items={MODES} value={mode} onChange={(value) => setMode(value as TravelMode)} name="contacto-viaje" label="Viaje del texto" variant="pill" />
        </div>
        {/* sharedSplit is the dialog's default for its shared pieces; each piece can still say its own. */}
        <Dialog.Root sharedSplit={mode}>
          <div className="contact-list">
            {CONTACTS.map((item) => (
              <Dialog.Trigger key={item.id} className="contact-card" onClick={() => setContact(item)}>
                <span className="contact-avatar" data-mk-shared={avatarShared} data-mk-shared-fade="">
                  {item.initials}
                </span>
                <span className="contact-card__text">
                  <span className="contact-card__name" data-mk-shared="contacto-nombre">{item.name}</span>
                  <span className="contact-card__role" data-mk-shared="contacto-rol">{item.role}</span>
                </span>
              </Dialog.Trigger>
            ))}
          </div>
          <Dialog.Content size="sm">
            <Dialog.Header>
              <div className="contact-head">
                <span className="contact-avatar contact-avatar--lg" data-mk-shared="contacto-avatar" data-mk-shared-fade="">
                  {contact.initials}
                </span>
                <div>
                  <Dialog.Title data-mk-shared="contacto-nombre">{contact.name}</Dialog.Title>
                  <Dialog.Description data-mk-shared="contacto-rol">{contact.role}</Dialog.Description>
                </div>
              </div>
              <Dialog.Actions>
                <Dialog.Close />
              </Dialog.Actions>
            </Dialog.Header>
            <Dialog.Body>
              <dl className="contact-notes">
                <div><dt>Próxima cita</dt><dd>{contact.next}</dd></div>
                <div><dt>Lugar</dt><dd>{contact.room}</dd></div>
              </dl>
            </Dialog.Body>
            <Dialog.Footer>
              <button type="button" className="mk-button mk-button--text" data-mk-close>
                Cerrar ficha
              </button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </div>
      <p className="out">{saved ? `Guardado: ${saved}` : 'Escribe y guarda'}</p>
    </div>
  );
}
