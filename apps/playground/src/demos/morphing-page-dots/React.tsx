import { useId, useState } from 'react';
import { MorphingPageDots } from '@yewdiel21/motion-kit/react';
import { SCENES } from '../_shared/scenes';
import './demo.css';
const scenes = SCENES.slice(0, 4);
export default function Demo() {
  const [index, setIndex] = useState(0);
  const id = useId(); const scene = scenes[index]!;
  return <div className="page-dots-demo" role="region" aria-roledescription="carrusel" aria-label="Lugares para desconectar">
    <figure id={id} aria-live="polite"><img src={scene.src} alt={scene.alt} /><figcaption><h3>{scene.caption}</h3><span>0{index + 1} / 04</span></figcaption></figure>
    <div className="page-dots-demo__navigation">
      <button className="page-dots-demo__arrow" type="button" aria-label="Imagen anterior" onClick={() => setIndex((n) => (n + 3) % 4)}>←</button>
      <MorphingPageDots count={4} value={index} onChange={setIndex} labels={scenes.map((s) => s.caption)} pageIds={scenes.map(() => id)} />
      <button className="page-dots-demo__arrow" type="button" aria-label="Imagen siguiente" onClick={() => setIndex((n) => (n + 1) % 4)}>→</button>
    </div>
  </div>;
}
