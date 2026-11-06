import { useRef, useState } from 'react';
import { FuseButton } from '@yewdiel21/motion-kit/react';
import type { FuseButtonInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { PHOTOS, PHOTO_LABELS, RECIPIENTS, REPLY_LABELS, REPLY_ACTIONS, PUBLISH_LABELS, request, upload, clock } from './content';
import '../_shared/ui-demo.css';
import './demo.css';

const num = (value: unknown) => (typeof value === 'number' ? value : undefined);
const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
const one = <T extends string>(value: unknown, options: readonly T[]) => (options.includes(value as T) ? (value as T) : undefined);
const people = (items: ReadonlyArray<{ count?: number }>) => items.reduce((sum, item) => sum + (item.count ?? 1), 0);

export default function Demo() {
  const custom = useCustomize();
  const [replyNote, setReplyNote] = useState('Abre «Responder a todos» para ver a quién llega.');
  const [photosNote, setPhotosNote] = useState('Nada subido todavía.');
  const [note, setNote] = useState('3 cambios sin publicar.');
  const reply = useRef<FuseButtonInstance | null>(null);
  const photos = useRef<FuseButtonInstance | null>(null);
  const replyState = useRef('idle');
  const photosState = useRef('idle');
  const sentTo = useRef(0);
  const uploaded = useRef(0);

  // The panel drives the reply button (the Customize target); the photos keep their stack.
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
    panelColor: str(custom.panelColor),
    itemColor: str(custom.itemColor),
    warnColor: str(custom.warnColor),
  };

  return (
    <div className="fuse-demo">
      <article className="ui-card fuse-mail">
        <header className="fuse-mail__head">
          <span className="fuse-mail__avatar" aria-hidden="true">
            LO
          </span>
          <span className="fuse-mail__from">
            <strong>Lucía Ortega</strong>
            <span>para Equipo de producto, Joaquín Rey y 4 más</span>
          </span>
          <span className="fuse-mail__time">09:42</span>
        </header>
        <div className="fuse-mail__body">
          <h3>Revisión del lanzamiento de otoño</h3>
          <p className="ui-meta">Os dejo el calendario final y las piezas que faltan. ¿Podéis confirmar antes del jueves quién se encarga de cada una?</p>
          <ul className="fuse-mail__files" aria-label="Adjuntos">
            <li>
              <span className="mk-icon" aria-hidden="true">
                description
              </span>
              calendario.pdf
            </li>
            <li>
              <span className="mk-icon" aria-hidden="true">
                image
              </span>
              piezas-otono.png
            </li>
          </ul>
        </div>
        <div className="fuse-foot">
          <p className="ui-out" aria-live="polite">
            {replyNote}
          </p>
          <FuseButton
            {...look}
            mode="bloom"
            icon="reply_all"
            columns={num(custom.columns) ?? 2}
            layout={one(custom.layout, ['list', 'grid', 'stack'] as const)}
            trigger={one(custom.trigger, ['click', 'hold'] as const)}
            side={one(custom.side, ['auto', 'top', 'bottom'] as const)}
            align={one(custom.align, ['start', 'center', 'end'] as const)}
            tone={one(custom.tone, ['neutral', 'danger'] as const)}
            selectable={custom.selectable === true}
            resetAfter={num(custom.resetAfter)}
            disabled={custom.disabled === true}
            aria-label="Responder al correo"
            items={RECIPIENTS}
            labels={REPLY_LABELS}
            secondary={REPLY_ACTIONS}
            instanceRef={reply}
            data-customize-target=""
            onConfirm={() => {
              sentTo.current = people(reply.current?.items ?? []);
              return request(false, 1200);
            }}
            onSecondary={() => setReplyNote('Responder solo a Lucía: listo para escribir.')}
            onRemove={(item) => setReplyNote(`${item.label} ya no recibirá la respuesta.`)}
            onStateChange={(state) => {
              const sent = sentTo.current;
              if (state === 'success') setReplyNote(`Enviado a ${sent === 1 ? '1 persona' : `${sent} personas`} a las ${clock()}.`);
              // Once the result has gone, everyone is back so it can be tried again.
              if (state === 'idle' && replyState.current === 'success') reply.current?.setItems(RECIPIENTS);
              replyState.current = state;
            }}
          />
        </div>
      </article>

      <article className="ui-card fuse-album">
        <div className="fuse-album__head">
          <span className="fuse-album__icon mk-icon" aria-hidden="true">
            photo_library
          </span>
          <span className="fuse-album__text">
            <h3>Viaje a la sierra</h3>
            <span className="ui-meta">Álbum compartido. Abre las fotos, quita las que sobren y súbelas.</span>
          </span>
        </div>
        <div className="fuse-foot">
          <p className="ui-out" aria-live="polite">
            {photosNote}
          </p>
          <FuseButton
            mode="bloom"
            layout="stack"
            icon="upload"
            aria-label="Fotos para subir"
            items={PHOTOS}
            labels={PHOTO_LABELS}
            instanceRef={photos}
            onConfirm={(detail) => {
              uploaded.current = photos.current?.items.length ?? 0;
              return upload(detail.progress);
            }}
            onStateChange={(state) => {
              const count = uploaded.current;
              if (state === 'success') setPhotosNote(`${count === 1 ? '1 foto subida' : `${count} fotos subidas`} a las ${clock()}.`);
              if (state === 'idle' && photosState.current === 'success') photos.current?.setItems(PHOTOS);
              photosState.current = state;
            }}
          />
        </div>
      </article>

      <article className="ui-card fuse-publish">
        <div className="fuse-publish__text">
          <h3>¿Publicar los cambios?</h3>
          <p className="ui-meta">Se verán en la web en unos segundos.</p>
        </div>
        <FuseButton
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
