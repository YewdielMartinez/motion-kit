import { useRef, useState } from 'react';
import { useThumbnailNav } from '@yewdiel21/motion-kit/react';

const categories = [
  { label: 'Campaigns', color: '#eb9f79', shape: '#8c3934' },
  { label: 'Editorial', color: '#afc1b5', shape: '#3f6263' },
  { label: 'Portraits', color: '#bdabce', shape: '#614d76' },
  { label: 'Objects', color: '#d9c781', shape: '#80713a' },
];
const artwork = (color: string, shape: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${color}"/><ellipse cx="44" cy="54" rx="22" ry="34" fill="${shape}"/><circle cx="38" cy="26" r="14" fill="#fff3"/></svg>`)}`;

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  useThumbnailNav(ref, { onSelect: setIndex });
  return <div className="demo-stack collection-stage" style={{ minHeight: '25rem', justifyContent: 'space-between', gap: '1rem' }}>
    <div>
      <p className="collection-kicker">thumbnail-nav</p>
      <h2 className="collection-title">Otra forma<br />de explorar.</h2>
    </div>
    <nav ref={ref} aria-label="Categorías de ejemplo" style={{ marginTop: '10rem' }}>
      {categories.map(({ label, color, shape }, position) => <button type="button" key={label} data-mk-thumbnail-item="" data-mk-label={label} aria-current={position === 0 ? 'page' : undefined}>
        <img src={artwork(color, shape)} alt="" width="32" height="32" />{label}
      </button>)}
    </nav>
    <p className="out" aria-live="polite">Categoría: {categories[index]!.label} · Tab, flechas y Escape</p>
  </div>;
}
