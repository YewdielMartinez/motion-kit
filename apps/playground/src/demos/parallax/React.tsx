import { useRef } from 'react';
import { useParallax } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLElement>(null);
  useParallax(ref);
  return (
    <div className="demo-stack">
      <div className="scroll-gap" />
      <figure className="photo-frame" ref={ref}>
        <div className="photo-fill" data-mk-parallax-target="">
          <span>React</span>
        </div>
      </figure>
      <div className="scroll-gap" />
    </div>
  );
}
