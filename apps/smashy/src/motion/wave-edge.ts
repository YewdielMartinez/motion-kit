import { gsap, reduced } from '@yewdiel21/motion-kit';

export const edgePath = (a: number, b: number, c: number) => `M0 ${a} C 25 ${b}, 75 ${c}, 100 ${a} V 20 H 0 Z`;

/** Borde ondulado vivo: tres tramos de 1 / 2 / 1.8 s desde 0 / .3 / .6 s, sine.inOut yoyo (CRAV). */
export function createWaveEdge(path: SVGPathElement) {
  const s = { a: 10, b: 6, c: 14 };
  const draw = () => path.setAttribute('d', edgePath(s.a, s.b, s.c));
  draw();
  if (reduced()) return { destroy() {} };
  const loop = { ease: 'sine.inOut', yoyo: true, repeat: -1 };
  const tweens = [
    gsap.to(s, { a: 12, duration: 1, ...loop }),
    gsap.to(s, { b: 13, duration: 2, delay: 0.3, ...loop }),
    gsap.to(s, { c: 5, duration: 1.8, delay: 0.6, ...loop }),
  ];
  gsap.ticker.add(draw);
  return {
    destroy() {
      gsap.ticker.remove(draw);
      tweens.forEach((t) => t.kill());
    },
  };
}
