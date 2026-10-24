import { gsap, reduced } from '@yewdiel21/motion-kit';
import { COLLAPSED, FLAT_BOTTOM, FULL, coverPath, revealPath, type Edge } from './wave-path';

export interface WaveTransition {
  /** Tres olas suben en cúpula (rojo, naranja, mostaza a 0/.1/.2 s) y el texto entra y late. */
  leave(): Promise<void>;
  /** Las capas liberan su borde inferior en orden inverso; el centro se retrasa y cuelga. Sin texto si label es false. */
  enter(options?: { label?: boolean }): Promise<void>;
  /** Cubre al instante (para la salida de la intro). */
  cover(): void;
}

// Tiempos de CRAV (05-15b1_xl_2nu.v.js, offset ~40499).
export function createWaveTransition(root: HTMLElement): WaveTransition {
  const paths = [...root.querySelectorAll<SVGPathElement>('path')];
  const label = root.querySelector<HTMLElement>('[data-wave-label]')!;
  let pulse: gsap.core.Tween | null = null;

  return {
    leave() {
      if (reduced()) return Promise.resolve();
      return new Promise((resolve) => {
        const tl = gsap.timeline({ onComplete: () => resolve() });
        paths.forEach((path, i) => {
          const e: Edge = { l: 101, c: 101, r: 101 };
          const draw = () => path.setAttribute('d', coverPath(e));
          path.setAttribute('d', FLAT_BOTTOM);
          tl.to(e, { c: -1, duration: 0.65, ease: 'power2.out', onUpdate: draw }, i * 0.1).to(
            e,
            { l: -1, r: -1, duration: 0.85, ease: 'power3.inOut', onUpdate: draw },
            i * 0.1,
          );
        });
        tl.fromTo(
          label,
          { scale: 0.7, opacity: 0, y: 30 },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'back.out(2)',
            onComplete: () => {
              pulse = gsap.to(label, { opacity: 0.3, duration: 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
            },
          },
          '-=0.4',
        );
      });
    },
    enter({ label: withLabel = true } = {}) {
      if (reduced()) {
        paths.forEach((p) => p.setAttribute('d', COLLAPSED));
        gsap.set(label, { opacity: 0 });
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        const tl = gsap.timeline({ onComplete: () => resolve() });
        [...paths].reverse().forEach((path, i) => {
          const e: Edge = { l: 101, c: 101, r: 101 };
          const draw = () => path.setAttribute('d', revealPath(e));
          path.setAttribute('d', FULL);
          tl.to(e, { l: -1, r: -1, duration: 0.75, ease: 'power2.inOut', onUpdate: draw }, i * 0.1).to(
            e,
            { c: -1, duration: 1.05, ease: 'power4.inOut', onUpdate: draw },
            i * 0.1,
          );
        });
        if (withLabel)
          tl.fromTo(
            label,
            { scale: 1, opacity: 1 },
            { scale: 1.3, opacity: 0, duration: 0.4, ease: 'power2.in', onStart: () => void pulse?.kill() },
            0,
          );
      });
    },
    cover() {
      paths.forEach((p) => p.setAttribute('d', FULL));
      gsap.set(label, { opacity: 0 });
    },
  };
}
