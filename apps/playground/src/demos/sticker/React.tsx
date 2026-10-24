import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useSticker } from '@yewdiel21/motion-kit/react';
import '../_shared/dovv-demo.css';

function Sticker({ tone, corner, style, children, onPeel }: { tone?: string; corner: 'tl' | 'tr' | 'bl' | 'br'; style: CSSProperties; children: ReactNode; onPeel?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useSticker(ref, { onPeel });
  return <div ref={ref} className={['mk-sticker', tone && `mk-sticker--${tone}`, `dovv-sticker-${corner}`].filter(Boolean).join(' ')} aria-hidden="true" style={style}>{children}</div>;
}

export default function Demo() {
  const [peeled, setPeeled] = useState(0);
  const count = () => setPeeled((n) => n + 1);
  return (
    <section className="dovv-stage">
      <div className="dovv-headline">
        <h2 className="dovv-wordmark">Stickers<br />que se despegan</h2>
        <Sticker tone="blue" corner="tl" onPeel={count} style={{ '--mk-sticker-rot': '-10deg', '--mk-sticker-delay': '.3s' } as CSSProperties}>
          <span className="mk-sticker__pill">hey!</span>
        </Sticker>
        <Sticker corner="tr" onPeel={count} style={{ '--mk-sticker-rot': '8deg', '--mk-sticker-delay': '.45s' } as CSSProperties}>
          <span className="mk-sticker__pill">Responde en 24 h</span>
        </Sticker>
        <Sticker tone="lime" corner="bl" onPeel={count} style={{ '--mk-sticker-rot': '-6deg', '--mk-sticker-delay': '.6s' } as CSSProperties}>
          <span className="mk-sticker__pill">Abiertos a proyectos</span>
        </Sticker>
        <Sticker tone="gold" corner="br" onPeel={count} style={{ '--mk-sticker-rot': '14deg', '--mk-sticker-delay': '.75s', '--mk-sticker-size': '4.5rem' } as CSSProperties}>
          <span className="mk-sticker__badge" style={{ fontSize: '2rem' }}>★</span>
        </Sticker>
      </div>
      <p className="dovv-lead" aria-live="polite">{peeled ? `Despegados: ${peeled}. Vuelven solos a los 2.5 s.` : 'useSticker en cada pieza; el holograma sigue al ratón.'}</p>
    </section>
  );
}
