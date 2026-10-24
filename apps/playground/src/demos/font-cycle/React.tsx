import { useRef, useState } from 'react';
import { useFontCycle } from '@yewdiel21/motion-kit/react';

function Word({ text, onSelect }: { text: string; onSelect: (word: string) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useFontCycle(ref, { faces: [
    { weight: 500, axes: { wght: 500 } },
    { family: 'Georgia, serif', weight: 900, style: 'italic', axes: { wght: 900 } },
  ] });
  return <button type="button" ref={ref} onClick={() => onSelect(text)} style={{ font: 'inherit', color: 'inherit', border: 0, background: 'none', padding: 0, cursor: 'pointer' }}>{text}</button>;
}

export default function Demo() {
  const [selected, setSelected] = useState('');
  return <div className="demo-stack collection-stage" style={{ alignItems: 'flex-start', gap: '1.25rem' }}>
    <p className="collection-kicker">font-cycle · hover + foco</p>
    <div style={{ display: 'grid', justifyItems: 'start', gap: '.25rem', fontSize: 'clamp(2rem,8vw,4.25rem)', lineHeight: 1, letterSpacing: '-.05em' }}>
      {['WORK', 'ABOUT', 'MEDIA'].map((text) => <Word key={text} text={text} onSelect={setSelected} />)}
    </div>
    <p className="out" aria-live="polite">{selected ? `Seleccionado: ${selected}` : 'Pasa el cursor o usa Tab · .6 s · power3.out'}</p>
  </div>;
}
