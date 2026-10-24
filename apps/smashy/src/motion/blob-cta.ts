import { createScope, gsap, reduced } from '@yewdiel21/motion-kit';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { BLOBS } from '../data/blobs';
import { magnetOffset } from '../lib/forces';

/** Hover: MorphSVG a otra silueta (.5 s back.out) y vuelta (.5 s back.in). Imán hasta 80 px fuera del botón, máx. 12 px. */
export function createBlobCta(btn: HTMLElement, { reach = 80, max = 12 } = {}) {
  gsap.registerPlugin(MorphSVGPlugin);
  const scope = createScope();
  const path = btn.querySelector<SVGPathElement>('path')!;
  const original = path.getAttribute('d')!;
  if (reduced()) return { destroy: () => scope.dispose() };
  let i = 0;
  scope.on(btn, 'pointerenter', () => void gsap.to(path, { morphSVG: BLOBS[i++ % BLOBS.length]!, duration: 0.5, ease: 'back.out(1.7)', overwrite: true }));
  scope.on(btn, 'pointerleave', () => void gsap.to(path, { morphSVG: original, duration: 0.5, ease: 'back.in(1.7)', overwrite: true }));
  if (matchMedia('(pointer: fine)').matches) {
    const qx = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3.out' });
    const qy = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3.out' });
    scope.on(
      window,
      'pointermove',
      (e: PointerEvent) => {
        const r = btn.getBoundingClientRect();
        const cx = r.left + r.width / 2 - Number(gsap.getProperty(btn, 'x'));
        const cy = r.top + r.height / 2 - Number(gsap.getProperty(btn, 'y'));
        const radius = Math.max(r.width, r.height) / 2 + reach;
        const [ox, oy] = magnetOffset(cx - e.clientX, cy - e.clientY, radius, max);
        qx(ox);
        qy(oy);
      },
      { passive: true },
    );
  }
  scope.add(() => {
    gsap.killTweensOf([path, btn]);
    path.setAttribute('d', original);
    gsap.set(btn, { clearProps: 'transform' });
  });
  return { destroy: () => scope.dispose() };
}
