import { useEffect, useRef, useState } from 'react';
import { Attachment, type AttachmentUpload } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [uploads, setUploads] = useState<Record<string, AttachmentUpload>>({});
  const [single, setSingle] = useState(true);
  const [message, setMessage] = useState('Arrastra una imagen o elígela');
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => window.clearInterval(timer));
  }, []);
  const stop = (id: string) => {
    window.clearInterval(timers.current.get(id));
    timers.current.delete(id);
  };
  // The app owns the upload; the component only shows what it is told.
  const upload = (id: string) => {
    let progress = 0;
    timers.current.set(
      id,
      window.setInterval(() => {
        progress = Math.min(100, progress + 10 + Math.random() * 15);
        setUploads((current) => ({ ...current, [id]: { progress, status: progress >= 100 ? 'complete' : 'uploading' } }));
        if (progress >= 100) stop(id);
      }, 260),
    );
  };
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Foto de perfil</h3>
          <p className="ui-meta">{single ? 'Una imagen: la nueva sustituye a la anterior.' : 'Varias imágenes, hasta 3.'}</p>
        </div>
        <div className="ui-row">
          <button type="button" className="ui-pill" aria-pressed={single} onClick={() => setSingle(true)}>
            Una
          </button>
          <button type="button" className="ui-pill" aria-pressed={!single} onClick={() => setSingle(false)}>
            Varias
          </button>
        </div>
        <Attachment
          accept="image/*"
          multiple={!single}
          maxFiles={3}
          maxSize={1024 * 1024}
          labels={{ choose: single ? 'Elige una imagen' : 'Elige imágenes' }}
          uploads={uploads}
          onFiles={(added) => {
            added.forEach((file) => upload(file.id));
            setMessage(`Subiendo ${added.map((file) => file.name).join(', ')}`);
          }}
          onRemove={(file, files) => {
            stop(file.id);
            setMessage(files.length ? `${files.length} en la lista` : 'Lista vacía');
          }}
          onReject={(rejections) => setMessage(`Rechazado: ${rejections.map((rejection) => rejection.message).join(' · ')}`)}
        />
        <p className="ui-out" aria-live="polite">
          {message}
        </p>
      </article>
    </div>
  );
}
