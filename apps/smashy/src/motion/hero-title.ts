import { SplitText, createScope, entrances, gsap, reduced, registerMotion } from '@yewdiel21/motion-kit';
import { repelOffset } from '../lib/forces';

export interface HeroTitle {
  play(): void;
  destroy(): void;
}

/**
 * Entrada de CRAV [data-pop]: palabras, .72 s, stagger .055, back.out(2.35), escala 0→1,
 * y aleatoria 18–40, giro −16…16. Después, las letras se apartan del cursor.
 */
export function createHeroTitle(el: HTMLElement, { radius = 140, max = 18 } = {}): HeroTitle {
  registerMotion();
  const scope = createScope();
  const split = SplitText.create(el, { type: 'words,chars', aria: 'auto' });
  scope.add(() => split.revert());
  const animate = entrances();
  if (animate) gsap.set(split.words, { scale: 0, transformOrigin: '50% 80%' });
  gsap.set(el, { visibility: 'visible' });
  scope.add(() => gsap.set(el, { clearProps: 'visibility' }));

  const startRepel = () => {
    if (reduced() || !matchMedia('(pointer: fine)').matches) return;
    const chars = split.chars as HTMLElement[];
    const qx = chars.map((c) => gsap.quickTo(c, 'x', { duration: 0.5, ease: 'power3.out' }));
    const qy = chars.map((c) => gsap.quickTo(c, 'y', { duration: 0.5, ease: 'power3.out' }));
    let px = -1e4;
    let py = -1e4;
    let dirty = false;
    scope.on(
      window,
      'pointermove',
      (e: PointerEvent) => {
        px = e.clientX;
        py = e.clientY;
        dirty = true;
      },
      { passive: true },
    );
    scope.on(document, 'pointerleave', () => {
      px = py = -1e4;
      dirty = true;
    });
    const tick = () => {
      if (!dirty) return;
      dirty = false;
      chars.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const cx = r.left + r.width / 2 - Number(gsap.getProperty(c, 'x'));
        const cy = r.top + r.height / 2 - Number(gsap.getProperty(c, 'y'));
        const [ox, oy] = repelOffset(cx - px, cy - py, radius, max);
        qx[i]!(ox);
        qy[i]!(oy);
      });
    };
    gsap.ticker.add(tick);
    scope.add(() => gsap.ticker.remove(tick));
  };

  let played = false;
  return {
    play() {
      if (played) return;
      played = true;
      if (!animate) return startRepel();
      const tween = gsap.fromTo(
        split.words,
        { scale: 0, y: () => gsap.utils.random(18, 40), rotation: () => gsap.utils.random(-16, 16) },
        { scale: 1, y: 0, rotation: 0, duration: 0.72, stagger: 0.055, ease: 'back.out(2.35)', onComplete: startRepel },
      );
      scope.add(() => tween.kill());
    },
    destroy: () => scope.dispose(),
  };
}
