import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanLoose, mount } from '../helpers';
import { media } from '../setup';
import { createGlowCard } from '../../src/components/glow-card/engine';

let frames: FrameRequestCallback[] = [];
const flush = () => {
  const queued = frames;
  frames = [];
  for (const callback of queued) callback(0);
};

beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  media.reduced = false;
});

const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;
const place = (el: Element, left: number, top: number, width: number, height: number) => {
  el.getBoundingClientRect = () => rect(left, top, width, height);
};
const pointer = (type: string, clientX: number, clientY: number, pointerType = 'mouse') => Object.assign(new Event(type, { bubbles: true }), { clientX, clientY, pointerType });
const on = (card: HTMLElement) => card.style.getPropertyValue('--mk-glow-on');
const edge = (card: HTMLElement) => Number(card.style.getPropertyValue('--mk-glow-edge'));

/** Two 100 × 100 cards, 20 px apart. */
const bento = () => {
  const root = mount(`<div class="grid">
    <a class="mk-glow-card" href="#a">A</a>
    <button class="mk-glow-card" type="button" style="color: red">B</button>
  </div>`).firstElementChild as HTMLElement;
  const [a, b] = [...root.children] as HTMLElement[];
  place(root, 0, 0, 220, 100);
  place(a!, 0, 0, 100, 100);
  place(b!, 120, 0, 100, 100);
  return { root, a: a!, b: b! };
};

describe('glow-card', () => {
  for (const reduced of [false, true]) {
    test(`one card: destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-glow-card"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createGlowCard(root, { size: 200, glowColor: 'red', fill: false });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      expect(root.hasAttribute('data-mk-glow')).toBe(true);
      expect(root.hasAttribute('data-mk-glow-group')).toBe(false);
      expect(instance.cards).toEqual([root]);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });

    test(`a group: destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const { root, a, b } = bento();
      const before = root.outerHTML;
      const instance = createGlowCard(root);
      expect(root.hasAttribute('data-mk-glow-group')).toBe(true);
      expect(instance.cards).toEqual([a, b]);
      document.dispatchEvent(pointer('pointermove', 50, 50));
      flush();
      instance.destroy();
      expect(cleanLoose(root.outerHTML)).toBe(cleanLoose(before));
      expect(b.style.color).toBe('red');
    });
  }

  test('without a root it warns and stays inert', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const instance = createGlowCard(null);
    expect(instance.cards).toEqual([]);
    instance.refresh();
    instance.destroy();
    warn.mockRestore();
  });

  test('options become custom properties; destroy() removes only those', () => {
    const root = mount('<div class="mk-glow-card" style="margin: 1px"></div>').firstElementChild as HTMLElement;
    const instance = createGlowCard(root, { glowColor: 'red', size: 200, intensity: 2, borderWidth: 2, radius: 16, fill: false });
    expect(root.style.getPropertyValue('--mk-glow-color')).toBe('red');
    expect(root.style.getPropertyValue('--mk-glow-size')).toBe('200px');
    expect(root.style.getPropertyValue('--mk-glow-intensity')).toBe('1');
    expect(root.style.getPropertyValue('--mk-glow-border-width')).toBe('2px');
    expect(root.style.getPropertyValue('--mk-glow-radius')).toBe('16px');
    expect(root.style.getPropertyValue('--mk-glow-fill')).toBe('0');
    root.style.padding = '2px';
    instance.destroy();
    expect(root.style.getPropertyValue('--mk-glow-color')).toBe('');
    expect(root.style.padding).toBe('2px');
    expect(root.style.margin).toBe('1px');
  });

  test('selector drives cards the page already styles', () => {
    const root = mount('<div><a class="door" href="#a">A</a><a class="door" href="#b">B</a><p>Texto</p></div>').firstElementChild as HTMLElement;
    const instance = createGlowCard(root, { selector: '.door' });
    expect(instance.cards).toHaveLength(2);
    expect(root.querySelectorAll('.door[data-mk-glow]')).toHaveLength(2);
    expect(root.querySelector('p')!.hasAttribute('data-mk-glow')).toBe(false);
    instance.destroy();
    expect(root.querySelector('[data-mk-glow]')).toBeNull();
  });

  test('the pointer lights the card under it and the border of its neighbour, by proximity', () => {
    const { root, a, b } = bento();
    const instance = createGlowCard(root, { proximity: 100 });
    document.dispatchEvent(pointer('pointermove', 60, 40));
    expect(on(a)).toBe('');
    flush();
    expect(a.style.getPropertyValue('--mk-glow-x')).toBe('60.0px');
    expect(a.style.getPropertyValue('--mk-glow-y')).toBe('40.0px');
    expect(on(a)).toBe('1');
    expect(edge(a)).toBe(1);
    expect(on(b)).toBe('0');
    const far = edge(b);
    expect(far).toBeGreaterThan(0);
    expect(far).toBeLessThan(1);
    expect(b.style.getPropertyValue('--mk-glow-x')).toBe('-60.0px');
    document.dispatchEvent(pointer('pointermove', 110, 40));
    flush();
    expect(on(a)).toBe('0');
    expect(edge(b)).toBeGreaterThan(far);
    instance.destroy();
  });

  test('moves in one frame are one update, and the pointer far away turns everything off', () => {
    const { root, a } = bento();
    const instance = createGlowCard(root, { proximity: 50 });
    document.dispatchEvent(pointer('pointermove', 10, 10));
    document.dispatchEvent(pointer('pointermove', 20, 20));
    expect(frames).toHaveLength(1);
    flush();
    expect(a.style.getPropertyValue('--mk-glow-x')).toBe('20.0px');
    document.dispatchEvent(pointer('pointermove', 900, 900));
    flush();
    expect(on(a)).toBe('0');
    expect(edge(a)).toBe(0);
    expect(a.style.getPropertyValue('--mk-glow-x')).toBe('20.0px');
    instance.destroy();
  });

  test('touch only lights while the finger is down', () => {
    const { root, a } = bento();
    const instance = createGlowCard(root);
    document.dispatchEvent(pointer('pointermove', 30, 30, 'touch'));
    expect(frames).toHaveLength(0);
    a.dispatchEvent(pointer('pointerdown', 30, 30, 'touch'));
    flush();
    expect(on(a)).toBe('1');
    document.dispatchEvent(pointer('pointermove', 40, 30, 'touch'));
    flush();
    expect(a.style.getPropertyValue('--mk-glow-x')).toBe('40.0px');
    document.dispatchEvent(pointer('pointerup', 40, 30, 'touch'));
    flush();
    expect(on(a)).toBe('0');
    expect(edge(a)).toBe(0);
    instance.destroy();
  });

  test('refresh picks up new cards and forgets removed ones', () => {
    const { root, a, b } = bento();
    const instance = createGlowCard(root);
    b.remove();
    const added = document.createElement('a');
    added.className = 'mk-glow-card';
    root.append(added);
    instance.refresh();
    expect(instance.cards).toEqual([a, added]);
    expect(added.hasAttribute('data-mk-glow')).toBe(true);
    expect(b.hasAttribute('data-mk-glow')).toBe(false);
    instance.destroy();
  });
});
