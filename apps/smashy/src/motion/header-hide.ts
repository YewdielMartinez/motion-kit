import { createScope, gsap, reduced } from '@yewdiel21/motion-kit';

export function headerAction(delta: number, y: number): 'show' | 'hide' | null {
  if (y < 10) return 'show';
  if (delta > 6) return 'hide';
  if (delta < -6) return 'show';
  return null;
}

/** Al bajar, y −(alto + 12); al subir, 0. .35 s power3.out (CRAV). */
export function createHeaderHide(header: HTMLElement, locked: () => boolean = () => false) {
  const scope = createScope();
  let last = scrollY;
  let hidden = false;
  const set = (hide: boolean) => {
    if (hide === hidden) return;
    hidden = hide;
    gsap.to(header, { y: hide ? -(header.offsetHeight + 12) : 0, duration: reduced() ? 0 : 0.35, ease: 'power3.out', overwrite: 'auto' });
  };
  scope.on(
    window,
    'scroll',
    () => {
      const y = scrollY;
      const act = locked() ? 'show' : headerAction(y - last, y);
      last = y;
      if (act) set(act === 'hide');
    },
    { passive: true },
  );
  scope.on(document, 'astro:after-swap', () => {
    last = 0;
    set(false);
  });
  return { destroy: () => scope.dispose() };
}
