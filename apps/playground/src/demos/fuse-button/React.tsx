import { useRef, useState } from 'react';
import { FuseButton } from '@yewdiel21/motion-kit/react';
import { collapse } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { FILES, DELETE_LABELS, PUBLISH_LABELS, request, clock, type DemoFile } from './content';
import '../_shared/ui-demo.css';
import './demo.css';

const num = (value: unknown) => (typeof value === 'number' ? value : undefined);
const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

export default function Demo() {
  const custom = useCustomize();
  const [files, setFiles] = useState<readonly DemoFile[]>(FILES);
  const [note, setNote] = useState('3 cambios sin publicar.');
  const list = useRef<HTMLUListElement>(null);
  const restore = useRef<HTMLButtonElement>(null);

  // Shared look from the panel (every instance), behaviour only on the publish pair.
  const look = {
    gooStrength: num(custom.gooStrength),
    duration: num(custom.duration),
    gap: num(custom.gap),
    height: num(custom.height),
    surfaceColor: str(custom.surfaceColor),
    primaryColor: str(custom.primaryColor),
    textColor: str(custom.textColor),
    primaryTextColor: str(custom.primaryTextColor),
    successColor: str(custom.successColor),
  };

  const removeRow = (id: string) => {
    const row = list.current?.querySelector<HTMLElement>(`[data-file="${id}"]`);
    if (!row) return;
    const hadFocus = row.contains(document.activeElement);
    const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLElement | null;
    setTimeout(() => {
      collapse(row, {
        onComplete: () => {
          setFiles((all) => all.filter((file) => file.id !== id));
          if (!hadFocus) return;
          requestAnimationFrame(() => (next?.querySelector<HTMLElement>('button:not([hidden])') ?? restore.current)?.focus());
        },
      });
    }, 650);
  };

  return (
    <div className="fuse-demo">
      <article className="ui-card fuse-files">
        <div className="fuse-files__head">
          <h3>Archivos compartidos</h3>
          <p className="ui-meta">Eliminar se confirma en la propia fila: Esc o un clic fuera lo cancela.</p>
        </div>
        <ul className="fuse-files__list" ref={list}>
          {files.map((file) => (
            <li key={file.id} className="fuse-file" data-file={file.id}>
              <span className="ui-file" aria-hidden="true">
                {file.kind}
              </span>
              <span className="fuse-file__name">
                <strong>{file.name}</strong>
                <span>{file.meta}</span>
              </span>
              <FuseButton
                {...look}
                mode="split"
                labels={DELETE_LABELS}
                aria-label={`Eliminar ${file.name}`}
                onConfirm={() => request('locked' in file)}
                onStateChange={(state) => state === 'success' && removeRow(file.id)}
              />
            </li>
          ))}
        </ul>
        <div className="fuse-files__empty" hidden={files.length > 0}>
          <span>No quedan archivos.</span>
          <button
            type="button"
            className="ui-pill"
            ref={restore}
            onClick={() => {
              setFiles(FILES);
              requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('button')?.focus());
            }}
          >
            Restaurar
          </button>
        </div>
      </article>

      <article className="ui-card fuse-publish" data-customize-target>
        <div className="fuse-publish__text">
          <h3>¿Publicar los cambios?</h3>
          <p className="ui-meta">Se verán en la web en unos segundos.</p>
        </div>
        <FuseButton
          {...look}
          mode={custom.mode === 'split' ? 'split' : 'fuse'}
          tone={custom.tone === 'danger' ? 'danger' : custom.tone === 'neutral' ? 'neutral' : undefined}
          align={custom.align === 'start' || custom.align === 'end' ? custom.align : undefined}
          resetAfter={num(custom.resetAfter)}
          disabled={custom.disabled === true}
          labels={PUBLISH_LABELS}
          onConfirm={() => request(false, 1200)}
          onCancel={() => setNote('Sigues con 3 cambios sin publicar.')}
          onStateChange={(state) => state === 'success' && setNote(`Publicado a las ${clock()}.`)}
        />
        <p className="ui-out" aria-live="polite">
          {note}
        </p>
      </article>
    </div>
  );
}
