/*
 * Motion/Framer's physical spring — stiffness, damping and mass, released from
 * rest at 0 toward 1 — the way Dousan declares its motion (400/10, 260/18…).
 * motionSpring() gives a GSAP ease plus the time it takes to settle;
 * springLinear() samples it as a CSS linear(). Stepbro's own springs (FA)
 * stay in springPath / springEase.
 */

const REST = 0.001;
const STEP = 1 / 240;
const LIMIT = 10;

export interface MotionSpring {
  /** Progress 0…1 over `duration` → position (overshoots when bouncy). */
  ease: (progress: number) => number;
  /** Seconds until it stays within 0.1 % of the target. */
  duration: number;
}

function position(stiffness: number, damping: number, mass: number) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return (t: number) => 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  if (zeta === 1) return (t: number) => 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const root = Math.sqrt(zeta * zeta - 1);
  const r1 = -w0 * (zeta - root);
  const r2 = -w0 * (zeta + root);
  return (t: number) => 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

const springs = new Map<string, MotionSpring>();

export function motionSpring(stiffness: number, damping: number, mass = 1): MotionSpring {
  const key = `${stiffness}/${damping}/${mass}`;
  const known = springs.get(key);
  if (known) return known;
  const x = position(Math.max(stiffness, 1e-6), Math.max(damping, 0), Math.max(mass, 1e-6));
  let settled = 0;
  for (let i = 0; i * STEP <= LIMIT; i++) if (Math.abs(x(i * STEP) - 1) > REST) settled = (i + 1) * STEP;
  const duration = Math.round(Math.min(settled, LIMIT) * 1000) / 1000;
  const spring: MotionSpring = {
    ease: (progress) => (progress <= 0 ? 0 : progress >= 1 ? 1 : x(progress * duration)),
    duration,
  };
  springs.set(key, spring);
  return spring;
}

/** Seconds a Motion spring takes to settle. */
export const springDuration = (stiffness: number, damping: number, mass = 1) => motionSpring(stiffness, damping, mass).duration;

/** The spring as a CSS linear() easing (pair it with springDuration). */
export function springLinear(stiffness: number, damping: number, mass = 1, points = 40) {
  const { ease } = motionSpring(stiffness, damping, mass);
  return `linear(${Array.from({ length: points + 1 }, (_, i) => Number(ease(i / points).toFixed(4))).join(', ')})`;
}
