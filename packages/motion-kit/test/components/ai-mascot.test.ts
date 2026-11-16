import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { AI_MASCOT_STATES, createAiMascot, type AiMascotOptions, type AiMascotState } from '../../src/components/ai-mascot/engine';
import { defineAiMascot, type MkAiMascotElement } from '../../src/components/ai-mascot/element';

/* The shared ticker, driven by hand at 60 Hz (dt = 1). */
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

/* An observer the tests can fire. */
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

const box = () => mount('<div class="mk-ai-mascot"></div>').firstElementChild as HTMLElement;
/* The default character is now the jelly; this suite is the blob's (unchanged), so it asks for it. The jelly has its own suite below. */
const start = (options: AiMascotOptions = {}) => {
  const root = box();
  const instance = createAiMascot(root, { character: 'blob', ...options });
  live.push(instance);
  return { root, instance };
};
const live: Array<{ destroy(): void }> = [];

const part = (root: Element, name: string) => root.querySelector<SVGElement>(`[data-mk-part="${name}"]`)!;
const parts = (root: Element, name: string) => [...root.querySelectorAll<SVGElement>(`[data-mk-part="${name}"]`)];
/** Height of a lens path (the closed shape of an eye or a mouth), from its top and bottom control points. */
const height = (el: Element) => {
  const numbers = el.getAttribute('d')!.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  return Math.max(...ys) - Math.min(...ys);
};
/** Left edge of a lens path: it moves with the gaze. */
const left = (el: Element) => Number(el.getAttribute('d')!.match(/^M(-?[\d.]+)/)![1]);
/** The hop and the squash: the last two terms of the body's matrix. */
const matrix = (root: Element) => part(root, 'body').getAttribute('transform')!.match(/-?[\d.]+/g)!.map(Number);
/** The floor light thins only while it is in the air (0.8 on the ground): breathing and squash do not touch it. */
const floor = (root: Element) => Number(root.querySelector<HTMLElement>('[data-mk-part="shadow"]')!.style.opacity);
const dotSize = (root: Element) => Number(part(root, 'dot').getAttribute('rx'));
const pointerMove = (clientX: number, clientY: number, pointerType = 'mouse') => window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY, pointerType, bubbles: true }));

beforeEach(() => {
  ticks.clear();
  watchers.length = 0;
});

afterEach(() => {
  while (live.length) live.pop()!.destroy();
  pointerMoveOff();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
/** The pointer module keeps its last position while something is bound; this leaves it clean. */
const pointerMoveOff = () => document.dispatchEvent(new PointerEvent('pointerout', { relatedTarget: null }));

describe('ai-mascot', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = box();
      root.setAttribute('style', 'margin: 4px;');
      root.setAttribute('aria-label', 'Mi asistente');
      const before = root.outerHTML;
      const instance = createAiMascot(root, { size: 64, colors: ['red'], interactive: true, state: 'typing', palette: 'candy' });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.setState('happy');
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
      expect(ticks.size).toBe(0);
    });
  }

  test('a missing root warns and gives an inert instance', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const instance = createAiMascot(null);
    expect(instance.state).toBe('idle');
    expect(() => {
      instance.setState('happy');
      instance.poke();
      instance.destroy();
    }).not.toThrow();
    warn.mockRestore();
  });

  test('renders on the server without throwing, and keeps the box size', async () => {
    const { createElement } = await import('react');
    const { renderToString } = await import('react-dom/server');
    const { AiMascot } = await import('../../src/components/ai-mascot/react');
    expect(renderToString(createElement(AiMascot, { size: 48 }))).toContain('--mk-ai-mascot-size:48px');
    const Untyped = AiMascot as unknown as (props: Record<string, unknown>) => ReturnType<typeof AiMascot>;
    expect(() => renderToString(createElement(Untyped, {}))).not.toThrow();
  });

  describe('states', () => {
    test('setState names the state, emits mk:state and calls onStateChange once per change', () => {
      const onStateChange = vi.fn();
      const { root, instance } = start({ onStateChange });
      const seen: unknown[] = [];
      root.addEventListener('mk:state', (event) => seen.push((event as CustomEvent).detail));
      instance.setState('thinking');
      instance.setState('thinking');
      expect(instance.state).toBe('thinking');
      expect(root.dataset.mkState).toBe('thinking');
      expect(root.getAttribute('aria-label')).toBe('Asistente pensando');
      expect(seen).toEqual([{ state: 'thinking', previous: 'idle' }]);
      expect(onStateChange).toHaveBeenCalledTimes(1);
      expect(onStateChange).toHaveBeenCalledWith('thinking', 'idle');
    });

    test('an unknown state is ignored, and starts as idle', () => {
      const { instance } = start({ state: 'dancing' as AiMascotState });
      expect(instance.state).toBe('idle');
      instance.setState('dancing' as AiMascotState);
      expect(instance.state).toBe('idle');
    });

    test('each state has its own face, also with reduced motion', () => {
      media.reduced = true;
      const { root, instance } = start();
      const faces = new Set<string>();
      for (const state of AI_MASCOT_STATES) {
        instance.setState(state);
        faces.add(`${part(root, 'eye').getAttribute('d')}|${part(root, 'mouth').getAttribute('d')}|${part(root, 'outline').getAttribute('d')}`);
      }
      expect(faces.size).toBe(AI_MASCOT_STATES.length);
    });

    test('the states change the expression as the brief says', () => {
      media.reduced = true;
      const { root, instance } = start();
      const eye = () => height(part(root, 'eye'));
      const rest = eye();
      instance.setState('listening');
      expect(eye()).toBeGreaterThan(rest);
      instance.setState('sleeping');
      expect(eye()).toBeLessThan(rest / 2);
      expect(Number(part(root, 'dim').getAttribute('opacity'))).toBeGreaterThan(0);
      instance.setState('error');
      expect(Number(part(root, 'alert').getAttribute('opacity'))).toBeGreaterThan(0);
      expect(part(root, 'eye').getAttribute('transform')).toMatch(/^rotate\(-/);
      expect(Number(part(root, 'brow').getAttribute('opacity'))).toBe(1);
    });

    test('a change retargets from where it is: nothing jumps mid-way', () => {
      // No random blink may land on the frames that are measured.
      const { root, instance } = start({ blink: false });
      run(5);
      const rest = height(part(root, 'eye'));
      instance.setState('sleeping');
      run(3);
      const midway = height(part(root, 'eye'));
      expect(midway).toBeLessThan(rest);
      expect(midway).toBeGreaterThan(height(part(root, 'eye')) - 1);
      instance.setState('listening');
      run(1);
      expect(Math.abs(height(part(root, 'eye')) - midway)).toBeLessThan(4);
      run(90);
      expect(height(part(root, 'eye'))).toBeGreaterThan(rest);
    });

    test('happy hops off the ground and lands', () => {
      const { root, instance } = start();
      run(3);
      expect(floor(root)).toBe(0.8);
      instance.setState('happy');
      let air = 1;
      for (let i = 0; i < 40; i++) {
        run();
        air = Math.min(air, floor(root));
      }
      expect(air).toBeLessThan(0.6);
      run(150);
      expect(floor(root)).toBe(0.8);
    });
  });

  describe('typing', () => {
    test('the body itself melts into three dots through the goo, and melts back', async () => {
      const { root, instance } = start();
      const goo = part(root, 'goo');
      const blur = root.querySelector('[data-mk-goo] feGaussianBlur')!;
      run(3);
      expect(dotSize(root)).toBe(0);
      instance.setState('typing');
      expect(goo.style.filter).toContain('url(');
      run(20);
      const melting = dotSize(root);
      expect(melting).toBeGreaterThan(0);
      expect(Number(part(root, 'body').getAttribute('opacity'))).toBe(1);
      run(120);
      expect(Number(part(root, 'body').getAttribute('opacity'))).toBe(0);
      expect(Number(part(root, 'features').getAttribute('opacity'))).toBe(0);
      expect(parts(root, 'dot').map((dot) => Number(dot.getAttribute('rx')) > 8)).toEqual([true, true, true]);
      // Parted: the goo cools and the filter goes, so the dots rest sharp.
      await vi.waitFor(() => expect(goo.style.filter).toBe(''), { timeout: 2000 });
      expect(blur.getAttribute('stdDeviation')).toBe('0.00');

      instance.setState('idle');
      expect(goo.style.filter).toContain('url(');
      run(150);
      expect(dotSize(root)).toBe(0);
      expect(Number(part(root, 'body').getAttribute('opacity'))).toBe(1);
      expect(Number(part(root, 'features').getAttribute('opacity'))).toBe(1);
      await vi.waitFor(() => expect(goo.style.filter).toBe(''), { timeout: 2000 });
    });

    test('leaving half way carries on from there', () => {
      const { root, instance } = start();
      run(3);
      instance.setState('typing');
      run(14);
      const melted = dotSize(root);
      expect(melted).toBeGreaterThan(0);
      instance.setState('idle');
      run(1);
      expect(Math.abs(dotSize(root) - melted)).toBeLessThan(2.5);
      run(120);
      expect(dotSize(root)).toBe(0);
    });

    test('the dots take turns in the air', () => {
      const { root } = start({ state: 'typing' });
      run(2);
      const heights = parts(root, 'dot').map(() => new Set<string>());
      for (let i = 0; i < 90; i++) {
        run();
        parts(root, 'dot').forEach((dot, n) => heights[n]!.add(dot.getAttribute('cy')!));
      }
      for (const seen of heights) expect(seen.size).toBeGreaterThan(10);
      const [a, b] = parts(root, 'dot').map((dot) => dot.getAttribute('cy'));
      expect(a).not.toBe(b);
    });

    test('reduced motion: three still dots at once, without goo', () => {
      media.reduced = true;
      const { root, instance } = start();
      instance.setState('typing');
      expect(part(root, 'goo').style.filter).toBe('');
      expect(dotSize(root)).toBeGreaterThan(8);
      expect(Number(part(root, 'body').getAttribute('opacity'))).toBe(0);
      expect(ticks.size).toBe(0);
    });
  });

  describe('level', () => {
    test('is clamped and read back', () => {
      const { instance } = start();
      instance.setLevel(4);
      expect(instance.level).toBe(1);
      instance.setLevel(-1);
      expect(instance.level).toBe(0);
      instance.setLevel(Number.NaN);
      expect(instance.level).toBe(0);
    });

    test('speaking: the voice opens the mouth and stretches the body', () => {
      const { root, instance } = start({ state: 'speaking' });
      instance.setLevel(0.001);
      run(30);
      const closed = height(part(root, 'mouth'));
      const sy = matrix(root)[3]!;
      instance.setLevel(1);
      run(30);
      expect(height(part(root, 'mouth'))).toBeGreaterThan(closed + 4);
      expect(matrix(root)[3]!).toBeGreaterThan(sy);
    });

    test('speaking without a level still talks', () => {
      const { root } = start({ state: 'speaking' });
      const seen = new Set<number>();
      for (let i = 0; i < 90; i++) {
        run();
        seen.add(Math.round(height(part(root, 'mouth'))));
      }
      expect(seen.size).toBeGreaterThan(2);
    });

    test('listening follows it too', () => {
      const { root, instance } = start({ state: 'listening' });
      run(60);
      const swell = matrix(root)[0]!;
      instance.setLevel(1);
      run(40);
      expect(matrix(root)[0]!).toBeGreaterThan(swell);
    });

    test('reduced motion: it answers at once, without a loop', () => {
      media.reduced = true;
      const { root, instance } = start({ state: 'speaking' });
      const closed = height(part(root, 'mouth'));
      instance.setLevel(1);
      expect(height(part(root, 'mouth'))).toBeGreaterThan(closed + 4);
      expect(ticks.size).toBe(0);
    });
  });

  describe('eyes', () => {
    const centred = (root: HTMLElement) => {
      const rect = vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 100, width: 96, height: 96, right: 196, bottom: 196, x: 100, y: 100, toJSON() {} });
      return rect;
    };

    test('follow the pointer, with no layout read per frame', () => {
      const { root } = start({ blink: false });
      const rect = centred(root);
      run(2);
      const ahead = left(part(root, 'eye'));
      pointerMove(900, 148);
      run(40);
      expect(left(part(root, 'eye'))).toBeGreaterThan(ahead + 1.5);
      const right = left(part(root, 'eye'));
      expect(rect.mock.calls.length).toBeLessThanOrEqual(1);
      pointerMove(-500, 148);
      run(50);
      expect(left(part(root, 'eye'))).toBeLessThan(right - 3);
      expect(rect.mock.calls.length).toBeLessThanOrEqual(1);
      window.dispatchEvent(new Event('scroll'));
      run(1);
      expect(rect.mock.calls.length).toBe(2);
    });

    test('a touch pointer is never followed', () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.99);
      const { root } = start({ blink: false });
      centred(root);
      run(2);
      const ahead = left(part(root, 'eye'));
      pointerMove(900, 148, 'touch');
      run(40);
      expect(Math.abs(left(part(root, 'eye')) - ahead)).toBeLessThan(0.5);
    });

    test('follow: false, and states that are busy, do not follow', () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.99);
      const { root, instance } = start({ follow: false, blink: false });
      centred(root);
      run(2);
      const ahead = left(part(root, 'eye'));
      pointerMove(900, 148);
      run(40);
      expect(Math.abs(left(part(root, 'eye')) - ahead)).toBeLessThan(0.5);
      // Bound again, the pointer is followed from its next move (its position is only known from events).
      instance.set({ follow: true });
      pointerMove(900, 150);
      run(40);
      expect(left(part(root, 'eye'))).toBeGreaterThan(ahead + 1.5);
      instance.setState('sleeping');
      run(80);
      const asleep = left(part(root, 'eye'));
      pointerMove(-500, 150);
      run(40);
      expect(Math.abs(left(part(root, 'eye')) - asleep)).toBeLessThan(0.3);
    });

    test('blink on their own, and blink: false keeps them open', () => {
      const lowest = (root: HTMLElement) => {
        let min = Infinity;
        for (let i = 0; i < 60 * 8; i++) {
          run();
          min = Math.min(min, height(part(root, 'eye')));
        }
        return min;
      };
      const open = start({ follow: false });
      const shut = start({ follow: false, blink: false });
      run(30);
      const rest = height(part(shut.root, 'eye'));
      expect(lowest(open.root)).toBeLessThan(rest * 0.3);
      expect(lowest(shut.root)).toBeGreaterThan(rest * 0.9);
    });

    test('reduced motion: the pointer is not even bound', () => {
      media.reduced = true;
      const add = vi.spyOn(window, 'addEventListener');
      start();
      expect(add.mock.calls.filter(([type]) => type === 'pointermove').length).toBe(1); // only the pointer-type check
    });
  });

  describe('poke', () => {
    test('a mascot that is not interactive is an image and ignores clicks', () => {
      const onPoke = vi.fn();
      const { root } = start({ onPoke });
      expect(root.getAttribute('role')).toBe('img');
      expect(root.getAttribute('aria-label')).toBe('Asistente en reposo');
      expect(root.hasAttribute('tabindex')).toBe(false);
      root.click();
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(onPoke).not.toHaveBeenCalled();
    });

    test('interactive: a focusable button that pokes on click, Enter and Space', () => {
      const onPoke = vi.fn();
      const { root } = start({ interactive: true, onPoke });
      const seen: unknown[] = [];
      root.addEventListener('mk:poke', (event) => seen.push((event as CustomEvent).detail));
      expect(root.getAttribute('role')).toBe('button');
      expect(root.getAttribute('tabindex')).toBe('0');
      root.click();
      for (const key of ['Enter', ' ']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        root.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      }
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true }));
      expect(onPoke).toHaveBeenCalledTimes(3);
      expect(seen[0]).toEqual({ state: 'idle' });
    });

    test('it smiles and hops, then goes back to its state, which never changed', () => {
      vi.useFakeTimers();
      const { root, instance } = start({ blink: false });
      run(3);
      const rest = height(part(root, 'eye'));
      instance.poke();
      expect(instance.state).toBe('idle');
      let air = 1;
      for (let i = 0; i < 30; i++) {
        run();
        air = Math.min(air, floor(root));
      }
      expect(air).toBeLessThan(0.7);
      expect(height(part(root, 'eye'))).toBeLessThan(rest * 0.75);
      vi.advanceTimersByTime(1200);
      run(60);
      expect(height(part(root, 'eye'))).toBeGreaterThan(rest * 0.9);
      vi.useRealTimers();
    });

    test('pressing squashes it at once, and letting go anywhere releases it', () => {
      const { root } = start({ interactive: true });
      run(30);
      const tall = matrix(root)[3]!;
      root.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
      run(10);
      expect(matrix(root)[3]!).toBeLessThan(tall - 0.05);
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      run(60);
      expect(matrix(root)[3]!).toBeGreaterThan(tall - 0.05);
    });

    test('interactive changes live', () => {
      const onPoke = vi.fn();
      const { root, instance } = start({ onPoke });
      instance.set({ interactive: true });
      expect(root.getAttribute('role')).toBe('button');
      root.click();
      expect(onPoke).toHaveBeenCalledTimes(1);
      instance.set({ interactive: false });
      expect(root.getAttribute('role')).toBe('img');
      expect(root.hasAttribute('tabindex')).toBe(false);
      root.click();
      expect(onPoke).toHaveBeenCalledTimes(1);
    });

    test('labels replace the accessible names', () => {
      const { root, instance } = start({ labels: { idle: 'Mochi', thinking: 'Mochi piensa' } });
      expect(root.getAttribute('aria-label')).toBe('Mochi');
      instance.setState('thinking');
      expect(root.getAttribute('aria-label')).toBe('Mochi piensa');
      instance.setState('happy');
      expect(root.getAttribute('aria-label')).toBe('Asistente contento');
    });

    test('after destroy() a late poke does nothing', () => {
      const onPoke = vi.fn();
      const { instance } = start({ onPoke });
      instance.destroy();
      instance.poke();
      expect(onPoke).not.toHaveBeenCalled();
    });
  });

  describe('size and colours', () => {
    test('size is one variable, and goes back to the CSS default', () => {
      const { root, instance } = start({ size: 32 });
      expect(root.style.getPropertyValue('--mk-ai-mascot-size')).toBe('32px');
      instance.set({ size: 200 });
      expect(root.style.getPropertyValue('--mk-ai-mascot-size')).toBe('200px');
      instance.set({ size: null });
      expect(root.style.getPropertyValue('--mk-ai-mascot-size')).toBe('');
    });

    test('the goo scales with the size', () => {
      const small = start({ size: 32, state: 'idle' });
      const large = start({ size: 200, state: 'idle' });
      run(2);
      small.instance.setState('typing');
      large.instance.setState('typing');
      expect(small.root.querySelector('[data-mk-goo] filter')).not.toBeNull();
      const blur = (root: Element) => Number(root.querySelector('[data-mk-goo] feGaussianBlur')!.getAttribute('stdDeviation'));
      return vi.waitFor(() => expect(blur(large.root)).toBeGreaterThan(blur(small.root) * 3), { timeout: 2000 });
    });

    test('colors go to the variables, and cycle if there are fewer than three', () => {
      const { root, instance } = start({ colors: ['#111111', '#222222'] });
      expect(root.style.getPropertyValue('--mk-ai-mascot-c1')).toBe('#111111');
      expect(root.style.getPropertyValue('--mk-ai-mascot-c2')).toBe('#222222');
      expect(root.style.getPropertyValue('--mk-ai-mascot-c3')).toBe('#111111');
      instance.set({ colors: null });
      expect(root.style.getPropertyValue('--mk-ai-mascot-c1')).toBe('');
    });

    test('the light is clipped by a real copy of the outline, kept in step with it', () => {
      const { root, instance } = start();
      run(2);
      instance.setState('happy');
      run(12);
      const d = part(root, 'outline').getAttribute('d');
      const copies = parts(root, 'contour');
      expect(copies).toHaveLength(3);
      expect(copies[0]!.parentElement!.tagName.toLowerCase()).toBe('clippath');
      for (const copy of copies) expect(copy.getAttribute('d')).toBe(d);
      expect(root.querySelector('clipPath use')).toBeNull();
    });

    test('ids are per instance, so several mascots can share a page', () => {
      const a = start();
      const b = start();
      expect(part(a.root, 'fill').id).not.toBe(part(b.root, 'fill').id);
    });
  });

  describe('the loop', () => {
    test('sleeps off screen and on a hidden page, and comes back', () => {
      vi.stubGlobal('IntersectionObserver', FakeIntersection);
      const { root, instance } = start();
      expect(ticks.size).toBe(1);
      watchers[0]!.fire(false);
      expect(ticks.size).toBe(0);
      // Asleep, a change is still drawn.
      instance.setState('sleeping');
      expect(root.dataset.mkState).toBe('sleeping');
      expect(height(part(root, 'eye'))).toBeLessThan(8);
      watchers[0]!.fire(true);
      expect(ticks.size).toBe(1);

      const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(ticks.size).toBe(0);
      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(ticks.size).toBe(1);
    });

    test('one subscription per instance, none with reduced motion', () => {
      start();
      start();
      expect(ticks.size).toBe(2);
      while (live.length) live.pop()!.destroy();
      expect(ticks.size).toBe(0);
      media.reduced = true;
      start();
      expect(ticks.size).toBe(0);
    });

    test('destroy() lets go of the pointer', () => {
      const remove = vi.spyOn(window, 'removeEventListener');
      const { instance } = start();
      instance.destroy();
      expect(remove.mock.calls.filter(([type]) => type === 'pointermove').length).toBe(2);
    });
  });

  describe('element', () => {
    beforeEach(() => defineAiMascot());

    const element = (attributes = '') => mount(`<mk-ai-mascot class="mk-ai-mascot" ${attributes}></mk-ai-mascot>`).firstElementChild as MkAiMascotElement;

    test('the state attribute changes the running engine, it does not recreate it', () => {
      const el = element('state="thinking"');
      const instance = el.instance;
      expect(el.state).toBe('thinking');
      const seen: string[] = [];
      el.addEventListener('mk:state', (event) => seen.push((event as CustomEvent).detail.state));
      el.setAttribute('state', 'happy');
      expect(el.instance).toBe(instance);
      expect(el.state).toBe('happy');
      el.state = 'error';
      expect(el.getAttribute('state')).toBe('error');
      el.removeAttribute('state');
      expect(el.state).toBe('idle');
      expect(seen).toEqual(['happy', 'error', 'idle']);
      expect(el.instance).toBe(instance);
    });

    test('other attributes flow in as well', () => {
      const el = element('character="blob" size="40" colors=\'["#123456"]\' follow="false" blink="false"');
      const instance = el.instance;
      expect(el.style.getPropertyValue('--mk-ai-mascot-size')).toBe('40px');
      expect(el.style.getPropertyValue('--mk-ai-mascot-c1')).toBe('#123456');
      el.setAttribute('size', '120');
      expect(el.style.getPropertyValue('--mk-ai-mascot-size')).toBe('120px');
      el.setAttribute('interactive', '');
      expect(el.getAttribute('role')).toBe('button');
      el.removeAttribute('interactive');
      expect(el.getAttribute('role')).toBe('img');
      el.removeAttribute('size');
      expect(el.style.getPropertyValue('--mk-ai-mascot-size')).toBe('');
      expect(el.instance).toBe(instance);
    });

    test('setLevel and poke pass through, and removing it destroys the engine', () => {
      const el = element('interactive');
      const poked = vi.fn();
      el.addEventListener('mk:poke', poked);
      el.setLevel(0.5);
      expect(el.level).toBe(0.5);
      el.poke();
      expect(poked).toHaveBeenCalledTimes(1);
      el.remove();
      expect(el.instance).toBeNull();
      expect(el.querySelector('[data-mk-part="stage"]')).toBeNull();
      expect(ticks.size).toBe(0);
    });
  });
});
