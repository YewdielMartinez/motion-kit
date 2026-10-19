import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { TIMING, motionSpring, springDuration, springLinear } from '../src';

describe('motionSpring (Motion stiffness / damping / mass)', () => {
  test('starts at 0, ends exactly at 1 in every regime', () => {
    for (const [k, c] of [
      [400, 10], // under-damped (ζ .25)
      [100, 20], // critical (ζ 1)
      [100, 60], // over-damped (ζ 3)
    ]) {
      const { ease, duration } = motionSpring(k!, c!);
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      expect(duration).toBeGreaterThan(0);
      expect(duration).toBeLessThan(10);
    }
  });

  test('under-damped overshoots; critical does not; less damping settles later', () => {
    const bouncy = motionSpring(400, 10);
    const samples = Array.from({ length: 200 }, (_, i) => bouncy.ease(i / 199));
    expect(Math.max(...samples)).toBeGreaterThan(1.3);
    const critical = motionSpring(100, 20);
    expect(Math.max(...Array.from({ length: 200 }, (_, i) => critical.ease(i / 199)))).toBeLessThanOrEqual(1);
    expect(springDuration(400, 10)).toBeGreaterThan(springDuration(260, 18));
    expect(springDuration(260, 18)).toBeGreaterThan(springDuration(300, 30));
    expect(springDuration(400, 10)).toBeCloseTo(1.346, 2);
  });

  test('springLinear samples the same curve for CSS', () => {
    const css = springLinear(260, 18);
    expect(css.startsWith('linear(0, ')).toBe(true);
    expect(css.endsWith(', 1)')).toBe(true);
    expect(css.split(',')).toHaveLength(41);
  });

  test("tokens.css carries Dousan's springs exactly as springLinear computes them", () => {
    const tokens = readFileSync(join(__dirname, '../src/css/tokens.css'), 'utf8');
    const token = (name: string) => tokens.match(new RegExp(`${name}:\\s*([^;]+);`))![1]!.trim();
    const [pk, pc] = TIMING.springs.press;
    const [sk, sc] = TIMING.springs.success;
    expect(token('--mk-ease-press')).toBe(springLinear(pk, pc));
    expect(token('--mk-dur-press')).toBe(`${springDuration(pk, pc)}s`);
    expect(token('--mk-ease-success')).toBe(springLinear(sk, sc));
    expect(token('--mk-dur-success')).toBe(`${springDuration(sk, sc)}s`);
  });
});
