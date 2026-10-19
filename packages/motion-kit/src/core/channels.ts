import { gsap } from 'gsap';

/**
 * Stepbro's per-property motion channels (ported from Kayro's spring-channels):
 * each value moves toward its target either on a spring (stiffness, damping, an
 * initial kick) or on an eased duration, all stepped on GSAP's ticker. Used by
 * surfaces that grow out of a control (liquid dialog, toasts) and floating windows.
 */

export type Channel =
  | { type: 'spring'; stiffness: number; damping: number; mass?: number; velocity?: number; direction?: number }
  | { type: 'ease'; duration: number; ease: (progress: number) => number };

export interface ChannelState {
  current: number;
  origin: number;
  target: number;
  velocity: number;
  elapsed: number;
  active: boolean;
  config: Channel | null;
}

export const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInCubic = (t: number) => t * t * t;

/** A cubic-bezier as a function of progress (Stepbro's `cr.bezier`). */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (t: number, a: number, b: number) => {
    const u = 1 - t;
    return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
  };
  return (progress: number) => {
    if (progress <= 0 || progress >= 1) return Math.min(1, Math.max(0, progress));
    let low = 0;
    let high = 1;
    let t = progress;
    for (let step = 0; step < 24; step += 1) {
      const x = at(t, x1, x2);
      if (Math.abs(x - progress) < 1e-5) break;
      if (x < progress) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return at(t, y1, y2);
  };
}

export const spring = (stiffness: number, damping: number, extra: { mass?: number; velocity?: number; direction?: number } = {}): Channel => ({
  type: 'spring',
  stiffness,
  damping,
  ...extra,
});

export const eased = (duration: number, ease: (progress: number) => number): Channel => ({ type: 'ease', duration, ease });

export const createChannelState = (value: number): ChannelState => ({
  current: value,
  origin: value,
  target: value,
  velocity: 0,
  elapsed: 0,
  active: false,
  config: null,
});

/** Advance one channel by `seconds`. Pure: exported for tests and custom loops. */
export function stepChannel(channel: ChannelState, seconds: number) {
  const config = channel.config;
  if (!channel.active || !config) return;
  if (config.type === 'spring') {
    // Sub-steps of at most 1/60 s keep stiff springs stable; a long frame is capped.
    const time = Math.min(0.064, Math.max(0, seconds));
    const steps = Math.max(1, Math.ceil(time / (1 / 60) - 1e-9));
    const step = time / steps;
    for (let index = 0; index < steps; index += 1) {
      const force = -config.stiffness * (channel.current - channel.target) - config.damping * channel.velocity;
      channel.velocity += (force / (config.mass ?? 1)) * step;
      channel.current += channel.velocity * step;
    }
    if (Math.abs(channel.velocity) <= 0.01 && Math.abs(channel.target - channel.current) <= 0.01) {
      channel.current = channel.target;
      channel.velocity = 0;
      channel.active = false;
    }
  } else {
    channel.elapsed += Math.max(0, seconds);
    const progress = Math.min(1, channel.elapsed / config.duration);
    channel.current = progress >= 1 ? channel.target : channel.origin + (channel.target - channel.origin) * config.ease(progress);
    if (progress >= 1) channel.active = false;
  }
}

/** Animate named values toward targets, each on its own channel, calling `onChange` per frame. */
export function channels<K extends string>(start: Record<K, number>, onChange: (name: K, value: number) => void) {
  const names = Object.keys(start) as K[];
  const state = Object.fromEntries(names.map((name) => [name, createChannelState(start[name])])) as Record<K, ChannelState>;
  let last = 0;
  let resolveDone: (() => void) | null = null;

  const tick = () => {
    const now = performance.now();
    const elapsed = Math.max(0, (now - last) / 1000);
    last = now;
    let running = false;
    for (const name of names) {
      const channel = state[name];
      if (!channel.active) continue;
      stepChannel(channel, elapsed);
      onChange(name, channel.current);
      running ||= channel.active;
    }
    if (!running) {
      gsap.ticker.remove(tick);
      resolveDone?.();
      resolveDone = null;
    }
  };

  return {
    state,
    /** Start moving; resolves when every channel has settled (or `stop()` is called). */
    animate(targets: Partial<Record<K, number>>, configs: Partial<Record<K, Channel>>): Promise<void> {
      for (const name of Object.keys(targets) as K[]) {
        const channel = state[name];
        const config = configs[name];
        if (!channel || !config) continue;
        channel.config = config;
        channel.origin = channel.current;
        channel.target = targets[name] as number;
        channel.elapsed = 0;
        if (config.type === 'spring' && config.velocity) {
          const sign = config.direction !== undefined ? Math.sign(config.direction) : Math.sign(channel.target - channel.current);
          channel.velocity = Math.abs(config.velocity) * sign;
        }
        channel.active = channel.target !== channel.current || channel.velocity !== 0;
      }
      last = performance.now();
      gsap.ticker.remove(tick);
      gsap.ticker.add(tick);
      resolveDone?.();
      return new Promise((resolve) => {
        resolveDone = resolve;
      });
    },
    stop() {
      gsap.ticker.remove(tick);
      for (const name of names) state[name].active = false;
      resolveDone?.();
      resolveDone = null;
    },
  };
}

/** A damped spring as an ease function of progress (Stepbro's `Vw`). */
export function springEase(ratio: number, velocity = 0) {
  const damping = Math.min(Math.max(ratio, 0.05), 0.999);
  const stiffness = 5.6;
  const frequency = (stiffness / damping) * Math.sqrt(1 - damping * damping);
  const phase = (velocity - stiffness) / frequency;
  return (progress: number) =>
    progress >= 1 ? 1 : 1 + Math.exp(-stiffness * progress) * (-Math.cos(frequency * progress) + phase * Math.sin(frequency * progress));
}
