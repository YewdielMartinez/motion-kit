import { useRef, useState } from 'react';
import { SignaturePad } from '@yewdiel21/motion-kit/react';
import type { SignatureData, SignaturePadInstance } from '@yewdiel21/motion-kit';
import '../_shared/ui-demo.css';
import '../_shared/intent-demos.css';

export default function Demo() {
  const [signature, setSignature] = useState<SignatureData>({ version: 1, strokes: [] });
  const [saved, setSaved] = useState<SignatureData | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [message, setMessage] = useState('Dibuja tu firma para empezar.');
  const [exporting, setExporting] = useState(false);
  const pad = useRef<SignaturePadInstance | null>(null);
  const download = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  };
  return (
    <div className="ui-demo signature-demo">
      <div>
        <h3 style={{ margin: '0 0 .35rem', fontSize: '1.2rem', fontWeight: 500 }}>Tu firma, a mano</h3>
        <p className="ui-meta">Dibuja, deshaz un trazo o prueba el modo de solo lectura.</p>
      </div>
      <SignaturePad
        value={signature}
        onChange={(data) => {
          setSignature(data);
          setMessage(data.strokes.length ? 'Firma lista. Puedes descargarla o guardar sus trazos.' : 'Dibuja tu firma para empezar.');
        }}
        instanceRef={pad}
        label="Firma de ejemplo"
        name="signature"
        readOnly={readOnly}
      />
      <div className="ui-row">
        <button type="button" className="ui-pill" disabled={!signature.strokes.length} onClick={() => {
          const svg = pad.current?.exportSVG();
          if (svg) { download(new Blob([svg], { type: 'image/svg+xml' }), 'firma.svg'); setMessage('SVG descargado con fondo transparente.'); }
        }}>Descargar SVG</button>
        <button type="button" className="ui-pill" disabled={!signature.strokes.length || exporting} onClick={async () => {
          setExporting(true);
          const blob = await pad.current?.exportPNG({ scale: 2 });
          setExporting(false);
          if (blob) { download(blob, 'firma.png'); setMessage('PNG descargado con fondo transparente.'); }
          else setMessage('PNG no disponible en este navegador. Puedes usar SVG.');
        }}>{exporting ? 'Preparando PNG…' : 'Descargar PNG'}</button>
        <button type="button" className="ui-pill" disabled={!signature.strokes.length} onClick={() => {
          setSaved(pad.current?.exportData() ?? null);
          setMessage('Trazos guardados en esta demostración. Puedes limpiarlos y restaurarlos.');
        }}>Guardar trazos</button>
        <button type="button" className="ui-pill" disabled={!saved || readOnly} onClick={() => {
          if (saved) { setSignature(saved); setMessage('Trazos restaurados.'); }
        }}>Restaurar trazos</button>
      </div>
      <label className="ui-row ui-meta">
        <input type="checkbox" checked={readOnly} onChange={(event) => setReadOnly(event.target.checked)} />
        Solo lectura
      </label>
      <p className="ui-out" role="status">{message}</p>
    </div>
  );
}
