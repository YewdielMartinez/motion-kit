/** Stepbro's curve paths (CustomEase SVG syntax). */
export const PATHS = {
  /** The signature: a strong deceleration that is not a plain ease-out. */
  signature: 'M0,0 C0.308,0.19 0.107,0.633 0.288,0.866 0.382,0.987 0.656,1 1,1',
  /** Lists and steps entering (`flowSoft`, also `numberSoft`). */
  flow: 'M0,0 C0.25,0.1 0.25,1 1,1',
  /** A conversation scrolling to its newest message. */
  chatScroll: 'M0,0 C0.308,0.19 0.318,0.567 0.5,0.8 0.593,0.921 0.656,1 1,1',
} as const;

/**
 * A damped spring sampled as an ease path (Stepbro's `FA`): `ratio` below 1
 * overshoots and settles, `velocity` is the starting speed.
 */
export function springPath(ratio: number, velocity = 0, steps = 72): string {
  const damping = Math.min(Math.max(ratio, 0.05), 0.999);
  const stiffness = 5.6;
  const frequency = (stiffness / damping) * Math.sqrt(1 - damping * damping);
  const phase = (velocity - stiffness) / frequency;
  const at = (time: number) =>
    1 + Math.exp(-stiffness * time) * (-Math.cos(frequency * time) + phase * Math.sin(frequency * time));
  let path = 'M0,0';
  for (let step = 1; step <= steps; step += 1) {
    const time = step / steps;
    path += ` L${time.toFixed(4)},${(step === steps ? 1 : at(time)).toFixed(4)}`;
  }
  return path;
}

/**
 * Stepbro's own linear() sampling of the signature curve (its backdrop tint),
 * for CSS and the Web Animations API.
 */
export const SIGNATURE_LINEAR =
  'linear(0 0%, .017 2.5%, .037 5%, .061 7.5%, .091 10%, .13 12.5%, .184 15%, .275 17.5%, .562 20%, .733 22.5%, .803 25%, .848 27.5%, .88 30%, .902 32.5%, .942 40%, .97 50%, .985 60%, .993 70%, .998 80%, 1 90%, 1 100%)';
