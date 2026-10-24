/** Bordes de una ola en el viewBox 0 0 100 100: izquierda, control central y derecha. */
export interface Edge {
  l: number;
  c: number;
  r: number;
}

/** Ola que sube desde abajo (salida de página). */
export const coverPath = (e: Edge) => `M -1 101 L 101 101 L 101 ${e.r} Q 50 ${e.c} -1 ${e.l} Z`;
/** Capa que cubre todo y libera su borde inferior hacia arriba (entrada de página). */
export const revealPath = (e: Edge) => `M -1 -1 L 101 -1 L 101 ${e.r} Q 50 ${e.c} -1 ${e.l} Z`;

export const FLAT_BOTTOM = coverPath({ l: 101, c: 101, r: 101 });
export const FULL = revealPath({ l: 101, c: 101, r: 101 });
export const COLLAPSED = revealPath({ l: -1, c: -1, r: -1 });
