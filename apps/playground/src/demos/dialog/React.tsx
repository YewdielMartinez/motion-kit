import { useState } from 'react';
import { Dialog } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';

export default function Demo() {
  const [saved, setSaved] = useState<string | null>(null);
  const [name, setName] = useState('');
  const c = useCustomize();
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
      <p className="out">{saved ? `Guardado: ${saved}` : 'Escribe y guarda'}</p>
    </div>
  );
}
