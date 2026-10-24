import { gsap } from '@yewdiel21/motion-kit';

/** Loader de CRAV: las capas caen de abajo arriba (y −800, stagger .22 s) y se apilan; el logo salta. ≈1.7 s. */
export function playIntro(root: HTMLElement): Promise<void> {
  const layers = [...root.querySelectorAll<HTMLElement>('[data-intro-layer]')].reverse();
  const logo = root.querySelector<HTMLElement>('[data-intro-logo]')!;
  return new Promise((resolve) => {
    gsap
      .timeline({ onComplete: () => resolve() })
      // Centrado vertical con yPercent (no con `translate` CSS, que GSAP absorbería al animar y).
      .set(layers, { yPercent: -50 })
      .fromTo(layers, { y: -800, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', stagger: 0.22 })
      .fromTo(logo, { opacity: 0, scale: 0.6, rotation: -8 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2.2)' }, '-=0.15')
      .to({}, { duration: 0.25 });
  });
}
