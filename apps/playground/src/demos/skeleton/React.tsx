import { useEffect, useState } from 'react';
import { Skeleton } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const PHOTO = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><rect width='640' height='360' fill='#e9e4da'/><circle cx='470' cy='120' r='54' fill='#f2b84b'/><path d='M0 300 L170 170 L290 270 L400 200 L640 330 V360 H0Z' fill='#7f9a7a'/><path d='M0 330 L220 240 L380 320 L640 280 V360 H0Z' fill='#4f6b52'/></svg>",
)}`;

export default function Demo() {
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState(0);
  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 1500);
    return () => window.clearTimeout(timer);
  }, [round]);
  return (
    <div className="ui-demo">
      <div className="ui-row">
        <button type="button" className="mk-button" onClick={() => setRound((n) => n + 1)}>
          Volver a cargar
        </button>
        <span className="ui-out" aria-live="polite">
          {loading ? 'Cargando artículo…' : 'Artículo cargado'}
        </span>
      </div>
      <Skeleton loading={loading} shape="image" animation="shimmer" label="Cargando imagen">
        <img src={PHOTO} alt="Paisaje de montaña al atardecer" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 24 }} />
      </Skeleton>
      <Skeleton loading={loading} shape="text" lines={4} animation="shimmer" label="Cargando texto">
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, fontWeight: 500 }}>Rutas cortas para el fin de semana</h3>
          <p className="ui-meta">Tres caminos de menos de dos horas, con miradores y fuentes. Llévate agua y sal temprano para evitar el calor del mediodía.</p>
        </div>
      </Skeleton>
    </div>
  );
}
