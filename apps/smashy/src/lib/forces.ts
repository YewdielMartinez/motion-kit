/** dx, dy = elemento − puntero. Máximo `max` a distancia 0, nada a partir de `radius`. */
export function repelOffset(dx: number, dy: number, radius: number, max: number): [number, number] {
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= radius) return [0, 0];
  const f = (1 - d / radius) * max;
  return [(dx / d) * f, (dy / d) * f];
}

/** Atracción lineal hacia el puntero: 0 en el centro, `max` en el borde del radio. */
export function magnetOffset(dx: number, dy: number, radius: number, max: number): [number, number] {
  if (Math.hypot(dx, dy) >= radius) return [0, 0];
  return [(-dx / radius) * max, (-dy / radius) * max];
}
