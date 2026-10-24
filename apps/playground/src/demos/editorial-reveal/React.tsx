import { useRef } from 'react';
import { useEditorialReveal } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const motion = useEditorialReveal(ref, { parallax: false });
  const replay = () => { motion.current?.reset(); requestAnimationFrame(() => motion.current?.play()); };
  return <div className="demo-stack"><div className="row"><button type="button" className="mk-button" onClick={replay}>Repetir entrada</button></div>
    <div ref={ref} className="mk-editorial-reveal" style={{ width: '100%', padding: 24, borderRadius: 20, background: 'var(--mk-surface)' }}>
      <header data-mk-editorial-header style={{ fontSize: 12, paddingBlock: 16 }}>STUDIO / 026</header>
      <section data-mk-tone="light"><h2 data-mk-editorial-title style={{ fontSize: 'clamp(36px,6vw,64px)', lineHeight: 1, letterSpacing: '-.06em', marginBlock: 32 }}>Todo empieza<br />con una idea.</h2>
        <a href="#editorial-react-contact" data-mk-editorial-card><div data-mk-editorial-card-image style={{ display: 'grid', placeItems: 'center', background: 'var(--mk-surface)', color: 'var(--mk-accent)', fontSize: 120 }}>◒</div><h3>Una nueva perspectiva.</h3></a>
      </section>
      <section id="editorial-react-contact" data-mk-editorial-group style={{ display: 'grid', gap: 20, paddingBlock: 40 }}>
        <h3 data-mk-cascade="rise">Hablemos de lo que sigue.</h3><p data-mk-cascade="fade">Un espacio para nuevas ideas.</p>
        <label data-mk-cascade="fade" style={{ display: 'grid', gap: 8 }}>Tu correo<input type="email" autoComplete="email" style={{ padding: 16, border: '1px solid var(--mk-outline-soft)', background: 'var(--mk-surface-2)', borderRadius: 8, color: 'inherit' }} /></label>
        <a href="mailto:hello@example.com" data-mk-editorial-button data-mk-cascade="fade"><span data-mk-editorial-button-content>Escribir al estudio</span></a>
      </section>
      <span data-mk-editorial-cursor hidden>Explorar ↗</span>
    </div><p className="out">useEditorialReveal · entra al hacerse visible · reset() + play() para repetir · entrada 1.2 s y escalonado .03 s.</p>
  </div>;
}
