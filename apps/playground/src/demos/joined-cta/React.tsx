import { useRef } from 'react';
import { useJoinedCta } from '@yewdiel21/motion-kit/react';
export default function Demo() {
  const ref = useRef<HTMLButtonElement>(null);
  useJoinedCta(ref);
  return <div style={{display:'grid',gap:'2rem',justifyItems:'center',padding:'2rem 0'}}>
    <p className="demo-label">Tres palabras, un gesto</p>
    <h2 style={{fontSize:'clamp(2rem,4vw,3.5rem)',lineHeight:1.08,letterSpacing:'-0.02em',textAlign:'center',margin:0}}>Let's build<br /><em>something together.</em></h2>
    <button ref={ref} type="button" className="mk-joined-cta" aria-label="Keep in touch"><span>KEEP</span><span>IN</span><span>TOUCH</span></button>
    <p className="demo-label">Mismo movimiento · hook React.</p>
  </div>;
}
