import { describe, expect, test } from 'vitest';
import { springPath } from '../src/core/curves';
import { bezier, createChannelState, eased, easeOut, spring, stepChannel } from '../src/core/channels';
import { splitGraphemes, splitWords } from '../src/core/split';
import { createScope } from '../src/core/scope';
import { mount } from './helpers';

describe('springPath', () => {
  const points = (path: string) =>
    [...path.matchAll(/L([\d.]+),([\d.-]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);

  test('runs from 0,0 to 1,1 and overshoots below a ratio of 1', () => {
    const path = springPath(0.52);
    expect(path.startsWith('M0,0')).toBe(true);
    expect(path.endsWith('L1.0000,1.0000')).toBe(true);
    expect(points(path).some(([, y]) => y > 1)).toBe(true);
  });
});

describe('channels', () => {
  const run = (state: ReturnType<typeof createChannelState>, seconds: number) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 60) stepChannel(state, 1 / 60);
  };

  test('a spring settles on its target', () => {
    const state = createChannelState(0);
    state.config = spring(144, 14);
    state.target = 1;
    state.active = true;
    run(state, 10);
    expect(state.current).toBeCloseTo(1, 2);
    expect(state.active).toBe(false);
  });

  test('an eased channel reaches its target exactly at its duration', () => {
    const state = createChannelState(0);
    state.config = eased(0.3, easeOut);
    state.target = 1;
    state.active = true;
    run(state, 0.15);
    expect(state.current).toBeGreaterThan(0);
    expect(state.current).toBeLessThan(1);
    run(state, 0.2);
    expect(state.current).toBe(1);
    expect(state.active).toBe(false);
  });

  test('bezier is anchored and monotonic for an ease-in-out shape', () => {
    const ease = bezier(0.8, 0.3, 0.5, 0.8);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    let last = 0;
    for (let p = 0.05; p < 1; p += 0.05) {
      expect(ease(p)).toBeGreaterThanOrEqual(last);
      last = ease(p);
    }
  });
});

describe('split', () => {
  test('wraps words and reverts to the original markup, leaving code blocks alone', () => {
    const host = mount('<div>Hola <b>mundo</b> bonito<pre>no split</pre></div>');
    const before = host.innerHTML;
    const split = splitWords(host.querySelector('div')!);
    expect(split.parts.map((part) => part.textContent)).toEqual(['Hola', 'mundo', 'bonito']);
    expect(host.querySelector('pre')!.innerHTML).toBe('no split');
    split.revert();
    expect(host.innerHTML).toBe(before);
  });

  test('graphemes keep combined emoji whole and respect the limit', () => {
    expect(splitGraphemes('añ👍🏽x', 3)).toEqual(['a', 'ñ', '👍🏽']);
  });
});

describe('scope.attr', () => {
  test('restores the original value, or its absence, on dispose', () => {
    const host = mount('<button aria-selected="false">a</button>');
    const button = host.querySelector('button')!;
    const scope = createScope();
    scope.attr(button, 'aria-selected', 'true');
    scope.attr(button, 'aria-selected', 'false');
    scope.attr(button, 'tabindex', '-1');
    expect(button.getAttribute('tabindex')).toBe('-1');
    scope.dispose();
    expect(button.getAttribute('aria-selected')).toBe('false');
    expect(button.hasAttribute('tabindex')).toBe(false);
  });
});

describe('pointer movement', () => {
  test('every recipe reads the same movement within a frame; the next frame starts from zero', async () => {
    const { bindPointer, takeMovement } = await import('../src/core/pointer');
    const { gsap } = await import('../src/core/gsap');
    const release = bindPointer();
    const move = (x: number, y: number) => window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
    gsap.ticker.tick();
    move(10, 10);
    move(30, 15);
    const first = takeMovement();
    const second = takeMovement();
    expect(first).toEqual({ mx: 20, my: 5 });
    expect(second).toEqual(first);
    gsap.ticker.tick();
    expect(takeMovement()).toEqual({ mx: 0, my: 0 });
    release();
  });
});
