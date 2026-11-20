import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mount } from '../helpers';
import { media } from '../setup';
import { AI_MASCOT_STATES, createAiMascot, type AiMascotOptions } from '../../src/components/ai-mascot/engine';
import { defineAiMascot, type MkAiMascotElement } from '../../src/components/ai-mascot/element';

/* The jelly is the default character; ai-mascot.test.ts covers the blob. Same hand-driven ticker (dt = 1 at 60 Hz). */
const ticks = new Set<(dt: number) => void>();
vi.mock('../../src/core/loop', () => ({
  subscribe: (fn: (dt: number) => void) => {
    ticks.add(fn);
    return () => ticks.delete(fn);
  },
}));
const run = (frames = 1) => {
  for (let i = 0; i < frames; i++) for (const fn of [...ticks]) fn(1);
};

const watchers: Array<{ fire(visible: boolean): void }> = [];
class FakeIntersection {
  constructor(private callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
    watchers.push(this);
  }
  fire(visible: boolean) {
    this.callback([{ isIntersecting: visible }]);
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

const live: Array<{ destroy(): void }> = [];
const box = () => mount('<div class="mk-ai-mascot"></div>').firstElementChild as HTMLElement;
const jelly = (options: AiMascotOptions = {}) => {
  const root = box();
  const instance = createAiMascot(root, options);
  live.push(instance);
  return { root, instance };
};
const part = (root: Element, name: string) => root.querySelector<SVGElement>(`[data-mk-part="${name}"]`)!;
const parts = (root: Element, name: string) => [...root.querySelectorAll<SVGElement>(`[data-mk-part="${name}"]`)];
const outline = (root: Element) => part(root, 'base').getAttribute('d')!;
const height = (el: Element) => {
  const numbers = el.getAttribute('d')!.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  return Math.max(...ys) - Math.min(...ys);
};

beforeEach(() => {
  ticks.clear();
  watchers.length = 0;
});

afterEach(() => {
  while (live.length) live.pop()!.destroy();
  document.dispatchEvent(new PointerEvent('pointerout', { relatedTarget: null }));
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ai-mascot: jelly', () => {
  test('the jelly is the default character, with the aurora palette', () => {
    const { root, instance } = jelly();
    expect(instance.character).toBe('jelly');
    expect(root.dataset.mkCharacter).toBe('jelly');
    expect(root.dataset.mkPalette).toBe('aurora');
    expect(root.querySelector('[data-mk-part="base"]')).not.toBeNull();
    expect(root.querySelector('[data-mk-part="outline"]')).toBeNull();
    expect(parts(root, 'mote')).toHaveLength(8);
  });

  test("character: blob keeps today's look and its colours, unless a palette is asked for", () => {
    const { root, instance } = jelly({ character: 'blob' });
    expect(instance.character).toBe('blob');
    expect(root.querySelector('[data-mk-part="outline"]')).not.toBeNull();
    expect(root.hasAttribute('data-mk-palette')).toBe(false);
    instance.set({ palette: 'ember' });
    expect(root.dataset.mkPalette).toBe('ember');
    instance.set({ palette: null });
    expect(root.hasAttribute('data-mk-palette')).toBe(false);
  });

  test('an unknown character or palette falls back', () => {
    const { root, instance } = jelly({ character: 'cat' as never, palette: 'neon' as never });
    expect(instance.character).toBe('jelly');
    expect(root.dataset.mkPalette).toBe('aurora');
  });

  test('the character changes live: same root, same state, same level, one loop', () => {
    const onStateChange = vi.fn();
    const { root, instance } = jelly({ state: 'thinking', level: 0.4, onStateChange });
    instance.set({ character: 'blob' });
    expect(instance.character).toBe('blob');
    expect(instance.state).toBe('thinking');
    expect(instance.level).toBe(0.4);
    expect(root.dataset.mkState).toBe('thinking');
    expect(root.querySelectorAll('[data-mk-part="stage"]')).toHaveLength(1);
    expect(root.querySelector('[data-mk-part="outline"]')).not.toBeNull();
    expect(ticks.size).toBe(1);
    instance.set({ character: 'jelly' });
    expect(root.querySelector('[data-mk-part="base"]')).not.toBeNull();
    expect(ticks.size).toBe(1);
    // A rebuild is not a change of state.
    expect(onStateChange).not.toHaveBeenCalled();
    instance.setState('happy');
    expect(onStateChange).toHaveBeenCalledWith('happy', 'thinking');
  });

  for (const character of ['jelly', 'blob'] as const) {
    test(`palette: the attribute names it, colors win over it, destroy() gives everything back (${character})`, () => {
      const root = box();
      const before = root.outerHTML;
      const instance = createAiMascot(root, { character, palette: 'citrus' });
      expect(root.dataset.mkPalette).toBe('citrus');
      instance.set({ palette: 'ocean', colors: ['#111111'] });
      expect(root.dataset.mkPalette).toBe('ocean');
      expect(root.style.getPropertyValue('--mk-ai-mascot-c1')).toBe('#111111');
      instance.set({ character: character === 'jelly' ? 'blob' : 'jelly' });
      expect(root.dataset.mkPalette).toBe('ocean');
      instance.destroy();
      expect(root.outerHTML).toBe(before);
      expect(ticks.size).toBe(0);
    });
  }

  test('each state has its own face and silhouette, also with reduced motion', () => {
    media.reduced = true;
    const { root, instance } = jelly();
    const faces = new Set<string>();
    for (const state of AI_MASCOT_STATES) {
      instance.setState(state);
      faces.add(`${part(root, 'eye').getAttribute('d')}|${part(root, 'mouth').getAttribute('d')}|${outline(root)}`);
    }
    expect(faces.size).toBe(AI_MASCOT_STATES.length);
    expect(ticks.size).toBe(0);
  });

  test('the states change the expression: wide eyes, closed lids, the error tint, orbits, rings of sound', () => {
    media.reduced = true;
    const { root, instance } = jelly();
    const eye = () => height(part(root, 'eye'));
    const rest = eye();
    instance.setState('listening');
    expect(eye()).toBeGreaterThan(rest);
    expect(Number(part(root, 'sound').getAttribute('opacity'))).toBeGreaterThan(0);
    instance.setState('thinking');
    expect(Number(part(root, 'orbit').getAttribute('opacity'))).toBeGreaterThan(0.1);
    instance.setState('sleeping');
    expect(eye()).toBeLessThan(rest / 2);
    expect(Number(part(root, 'dim').getAttribute('opacity'))).toBeGreaterThan(0);
    instance.setState('error');
    expect(Number(part(root, 'alert').getAttribute('opacity'))).toBeGreaterThan(0);
    expect(part(root, 'eye').getAttribute('transform')).toMatch(/^rotate\(-/);
  });

  test('a poke makes a wave that travels round the body and settles', () => {
    const { root, instance } = jelly({ blink: false, follow: false });
    run(3);
    const rest = outline(root);
    instance.poke();
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      run();
      seen.add(outline(root));
    }
    expect(seen.size).toBeGreaterThan(30);
    expect(seen.has(rest)).toBe(false);
  });

  test('wobble: 0 keeps the outline still; any other value moves it', () => {
    const shapes = (wobble: number) => {
      const { root, instance } = jelly({ blink: false, follow: false, wobble });
      run(3);
      instance.poke();
      // Once the smile has settled, only the ring can still move the outline.
      run(50);
      const seen = new Set<string>();
      for (let i = 0; i < 20; i++) {
        run();
        seen.add(outline(root));
      }
      return seen.size;
    };
    const still = shapes(0);
    const alive = shapes(1);
    expect(alive).toBeGreaterThan(14);
    expect(still).toBeLessThan(alive / 2);
  });

  test('wobble changes live', () => {
    const { root, instance } = jelly({ blink: false, follow: false, wobble: 0 });
    run(3);
    instance.set({ wobble: 1 });
    instance.poke();
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      run();
      seen.add(outline(root));
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  test('glow dims the halo, live', () => {
    const { root, instance } = jelly({ glow: 1 });
    run(60);
    const halo = () => Number(part(root, 'glow').style.opacity);
    const bright = halo();
    expect(bright).toBeGreaterThan(0.3);
    instance.set({ glow: 0 });
    run(2);
    expect(halo()).toBe(0);
    instance.set({ glow: 1 });
    run(2);
    expect(halo()).toBeCloseTo(bright, 1);
  });

  test('speed sets how fast the light flows', () => {
    const travel = (speed: number) => {
      const { root, instance } = jelly({ state: 'thinking', follow: false, blink: false, speed });
      run(60);
      const at = () => parts(root, 'volume').map((v) => Number(v.getAttribute('cx')));
      // Path length frame by frame: the flow starts at a random phase, so one net displacement can cancel out.
      let path = 0;
      let last = at();
      for (let i = 0; i < 120; i++) {
        run();
        const next = at();
        path += next.reduce((sum, value, k) => sum + Math.abs(value - last[k]!), 0);
        last = next;
      }
      instance.destroy();
      return path;
    };
    expect(travel(3)).toBeGreaterThan(travel(1) * 1.5);
  });

  test('sparkles leave the body when it is happy, then are gone', () => {
    const { root, instance } = jelly({ blink: false, follow: false });
    run(3);
    instance.setState('happy');
    let lit = 0;
    for (let i = 0; i < 30; i++) {
      run();
      lit = Math.max(lit, ...parts(root, 'star').map((star) => Number(star.getAttribute('opacity'))));
    }
    expect(lit).toBeGreaterThan(0.5);
    run(240);
    // Still happy, but the burst is over.
    expect(parts(root, 'star').every((star) => star.getAttribute('opacity') === '0')).toBe(true);
  });

  test('reduced motion: still sparkles when happy, none at rest, no loop', () => {
    media.reduced = true;
    const { root, instance } = jelly();
    const shown = () => parts(root, 'star').filter((star) => Number(star.getAttribute('opacity')) > 0).length;
    expect(shown()).toBe(0);
    instance.setState('happy');
    expect(shown()).toBeGreaterThanOrEqual(3);
    expect(ticks.size).toBe(0);
  });

  test('typing melts the jelly into three beads through the goo, and the goo goes once they have parted', async () => {
    const { root, instance } = jelly();
    const goo = part(root, 'goo');
    run(3);
    instance.setState('typing');
    expect(goo.style.filter).toContain('url(');
    run(140);
    expect(Number(part(root, 'body').getAttribute('opacity'))).toBe(0);
    expect(parts(root, 'dot').map((dot) => Number(dot.getAttribute('rx')) > 8)).toEqual([true, true, true]);
    await vi.waitFor(() => expect(goo.style.filter).toBe(''), { timeout: 2000 });
    instance.setState('idle');
    run(150);
    expect(Number(part(root, 'body').getAttribute('opacity'))).toBe(1);
  });

  test('speaking follows the level: the mouth opens and the core burns', () => {
    const { root, instance } = jelly({ state: 'speaking', follow: false, blink: false });
    instance.setLevel(0.001);
    run(40);
    const closed = height(part(root, 'mouth'));
    const core = Number(part(root, 'core').getAttribute('opacity'));
    instance.setLevel(1);
    run(40);
    expect(height(part(root, 'mouth'))).toBeGreaterThan(closed + 4);
    expect(Number(part(root, 'core').getAttribute('opacity'))).toBeGreaterThan(core);
  });

  test('it sleeps off screen and on a hidden page, one subscription per instance', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersection);
    jelly();
    expect(ticks.size).toBe(1);
    watchers[0]!.fire(false);
    expect(ticks.size).toBe(0);
    watchers[0]!.fire(true);
    expect(ticks.size).toBe(1);
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ticks.size).toBe(0);
    visibility.mockReturnValue('visible');
  });

  test('interactive: a button that pokes on click, Enter and Space', () => {
    const onPoke = vi.fn();
    const { root } = jelly({ interactive: true, onPoke });
    expect(root.getAttribute('role')).toBe('button');
    root.click();
    for (const key of ['Enter', ' ']) root.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    expect(onPoke).toHaveBeenCalledTimes(3);
  });

  describe('element and React', () => {
    beforeEach(() => defineAiMascot());
    const element = (attributes = '') => mount(`<mk-ai-mascot class="mk-ai-mascot" ${attributes}></mk-ai-mascot>`).firstElementChild as MkAiMascotElement;

    test('character, palette, wobble, glow and speed attributes reach the engine and change it in place', () => {
      const el = element('palette="candy" wobble="0"');
      const instance = el.instance;
      expect(el.dataset.mkCharacter).toBe('jelly');
      expect(el.dataset.mkPalette).toBe('candy');
      el.setAttribute('palette', 'ocean');
      expect(el.dataset.mkPalette).toBe('ocean');
      el.removeAttribute('palette');
      expect(el.dataset.mkPalette).toBe('aurora');
      el.setAttribute('character', 'blob');
      expect(el.querySelector('[data-mk-part="outline"]')).not.toBeNull();
      el.setAttribute('glow', '0.5');
      el.setAttribute('speed', '2');
      el.removeAttribute('character');
      expect(el.querySelector('[data-mk-part="base"]')).not.toBeNull();
      expect(el.instance).toBe(instance);
    });

    test('React renders the new props on the server without throwing', async () => {
      const { createElement } = await import('react');
      const { renderToString } = await import('react-dom/server');
      const { AiMascot } = await import('../../src/components/ai-mascot/react');
      expect(() => renderToString(createElement(AiMascot, { character: 'blob', palette: 'ember', wobble: 0.5, glow: 1.2, speed: 2, size: 40 }))).not.toThrow();
    });
  });

  test('the stylesheet documents its variables and palettes, with the old defaults as fallbacks', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/ai-mascot/ai-mascot.css'), 'utf8');
    for (const name of ['--mk-ai-mascot-size', '--mk-ai-mascot-c1', '--mk-ai-mascot-color-1', '--mk-ai-mascot-core', '--mk-ai-mascot-lit', '--mk-ai-mascot-eyeglow', '--mk-ai-mascot-halo', '--mk-ai-mascot-halo-size', '--mk-ai-mascot-ink']) expect(css).toContain(name);
    expect(css).toContain('var(--mk-chart-1, #3987e5)');
    expect(css).toContain('var(--mk-chart-7, #9085e9)');
    expect(css).toContain('var(--mk-chart-5, #e87ba4)');
    for (const palette of ['aurora', 'candy', 'citrus', 'ocean', 'ember', 'theme']) expect(css).toContain(`[data-mk-palette='${palette}']`);
    expect(css).toContain('light-dark(');
  });
});
