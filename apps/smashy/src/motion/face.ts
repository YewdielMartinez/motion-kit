import { createScope, gsap, reduced } from '@yewdiel21/motion-kit';

/** Desplazamiento de la pupila (unidades del ojo, 100×120) hacia el puntero; máximo `max`. */
export function pupilOffset(dx: number, dy: number, max = 14): [number, number] {
  const d = Math.hypot(dx, dy);
  if (d === 0) return [0, 0];
  const k = Math.min(1, d / 400) * max;
  return [(dx / d) * k, (dy / d) * k];
}

/** Ojos que siguen al cursor y parpadean cada 2.5–5 s; cejas que saltan al parpadear; guantes que saludan. */
export function createFace(root: HTMLElement) {
  const scope = createScope();
  if (reduced()) return { destroy: () => scope.dispose() };
  const eyes = [...root.querySelectorAll<SVGGElement>('[data-eye]')];
  const pupils = [...root.querySelectorAll<SVGGElement>('[data-pupil]')];
  const brows = [...root.querySelectorAll<SVGUseElement>('[data-brow]')];
  const gloves = [...root.querySelectorAll<SVGGElement>('[data-glove] use')];

  const qx = pupils.map((p) => gsap.quickTo(p, 'x', { duration: 0.35, ease: 'power3.out' }));
  const qy = pupils.map((p) => gsap.quickTo(p, 'y', { duration: 0.35, ease: 'power3.out' }));
  scope.on(
    window,
    'pointermove',
    (e: PointerEvent) => {
      pupils.forEach((p, i) => {
        const r = p.getBoundingClientRect();
        const [ox, oy] = pupilOffset(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        qx[i]!(ox);
        qy[i]!(oy);
      });
    },
    { passive: true },
  );

  let timer: ReturnType<typeof setTimeout>;
  const blink = () => {
    gsap
      .timeline()
      .to(eyes, { scaleY: 0.08, duration: 0.07, ease: 'power2.in', transformOrigin: '50% 50%' })
      .to(brows, { y: -14, duration: 0.12, ease: 'power2.out' }, 0)
      .to(eyes, { scaleY: 1, duration: 0.12, ease: 'power2.out' })
      .to(brows, { y: 0, duration: 0.35, ease: 'elastic.out(1, 0.5)' }, '-=0.05');
    timer = setTimeout(blink, gsap.utils.random(2500, 5000));
  };
  timer = setTimeout(blink, 1200);
  scope.add(() => clearTimeout(timer));

  const wave = gloves.length
    ? gsap.to(gloves, { rotation: 10, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 90%', stagger: 0.3 })
    : null;
  scope.add(() => {
    wave?.kill();
    gsap.killTweensOf([...eyes, ...pupils, ...brows, ...gloves]);
  });
  return { destroy: () => scope.dispose() };
}
