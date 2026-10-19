import { useRef } from 'react';
import { useMarquee } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  useMarquee(ref, { speed: 1.5 });
  return (
    <div className="demo-stack">
      <div className="marquee-band mk-fade-x-soft" ref={ref}>
        <ul className="marquee-group">
          {['React', 'Astro', 'GSAP', 'Motion'].map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
