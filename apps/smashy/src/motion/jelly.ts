import { gsap, reduced } from '@yewdiel21/motion-kit';

/** Alturas de la ola en reposo (viewBox 0 0 1536 300): borde izquierdo, tres pares control/punto y borde derecho. */
export const JELLY_REST = [155, 45, 175, 96, 146, 111, 98] as const;

export const jellyPath = ([l, c1, p1, c2, p2, c3, r]: readonly number[]) =>
  `M1536 0 H0 V${l} S184 ${c1} 461 ${p1} S860 ${c2} 1121 ${p2} S1413 ${c3} 1536 ${r} V0 Z`;

/** Ola "jelly" de CRAV: los puntos oscilan en bucle (1 / 2 / 1.8 s, sine.inOut) y se estira con el scroll. */
export function createJelly(path: SVGPathElement) {
  const v: number[] = [...JELLY_REST];
  const draw = () => path.setAttribute('d', jellyPath(v.map((n) => Math.round(n))));
  draw();
  if (reduced()) return { destroy() {} };
  const loop = { ease: 'sine.inOut', yoyo: true, repeat: -1 } as const;
  const state = { a: 0, b: 0, c: 0 };
  const tweens = [
    gsap.to(state, { a: 1, duration: 1, ...loop }),
    gsap.to(state, { b: 1, duration: 2, delay: 0.3, ...loop }),
    gsap.to(state, { c: 1, duration: 1.8, delay: 0.6, ...loop }),
  ];
  const tick = () => {
    v[0] = JELLY_REST[0] + state.a * 30;
    v[1] = JELLY_REST[1] + state.b * 60;
    v[2] = JELLY_REST[2] - state.c * 40;
    v[3] = JELLY_REST[3] + state.a * 50;
    v[4] = JELLY_REST[4] - state.b * 30;
    v[5] = JELLY_REST[5] + state.c * 45;
    v[6] = JELLY_REST[6] - state.a * 25;
    draw();
  };
  gsap.ticker.add(tick);
  return {
    destroy() {
      gsap.ticker.remove(tick);
      tweens.forEach((t) => t.kill());
    },
  };
}
