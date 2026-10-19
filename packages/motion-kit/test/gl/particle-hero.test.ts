import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createParticleHero } from '../../src/gl';

/** Just enough of a 2D context for the text masks and the fallback renderer. */
function fakeContext(canvas: HTMLCanvasElement) {
  const calls = { arc: 0, clearRect: 0 };
  const ctx = {
    canvas,
    calls,
    font: '',
    fillStyle: '',
    textAlign: 'center',
    textBaseline: 'middle',
    fillRect() {},
    fillText() {},
    measureText: (text: string) => ({ width: text.length * 40 }),
    // A dark block in the middle: the "letters".
    getImageData: (_x: number, _y: number, w: number, h: number) => {
      const data = new Uint8ClampedArray(w * h * 4).fill(255);
      for (let y = h / 2 - 20; y < h / 2 + 20; y++)
        for (let x = w / 2 - 60; x < w / 2 + 60; x++) data.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3);
      return { data, width: w, height: h };
    },
    clearRect() {
      calls.clearRect++;
    },
    beginPath() {},
    arc() {
      calls.arc++;
    },
    fill() {},
  };
  return ctx;
}

const contexts = new Map<HTMLCanvasElement, ReturnType<typeof fakeContext>>();
const withCanvas2d = () =>
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
    if (kind !== '2d') return null; // no WebGL2 in jsdom
    if (!contexts.has(this)) contexts.set(this, fakeContext(this));
    return contexts.get(this) as unknown as RenderingContext;
  } as typeof HTMLCanvasElement.prototype.getContext);

afterEach(() => {
  vi.restoreAllMocks();
  contexts.clear();
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('particle-hero (/gl)', () => {
  test('without WebGL2 it falls back to Canvas2D, adds one decorative canvas and cleans up', () => {
    withCanvas2d();
    const root = mount('<section class="hero"><h1>Hola</h1></section>').firstElementChild as HTMLElement;
    const onMode = vi.fn();
    const hero = createParticleHero(root, { words: ['HOLA'], size: 32, onMode });
    expect(hero.mode).toBe('canvas2d');
    expect(onMode).toHaveBeenCalledWith('canvas2d');
    expect(root.dataset.mkMode).toBe('canvas2d');
    expect(root.classList.contains('mk-particle-hero')).toBe(true);
    const canvas = root.querySelector('canvas')!;
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(canvas.className).toBe('mk-particle-hero__canvas');
    expect(createParticleHero(root)).toBe(hero);
    hero.setWord('OTRA');
    hero.setTextureMix(1);
    hero.setPattern(2);
    hero.pause();
    hero.resume();
    hero.destroy();
    expect(root.outerHTML).toBe('<section class="hero"><h1>Hola</h1></section>');
    hero.setWord('NADA');
  });

  test('reduced motion draws one still composition', () => {
    media.reduced = true;
    withCanvas2d();
    const root = mount('<section></section>').firstElementChild as HTMLElement;
    const hero = createParticleHero(root, { size: 32 });
    const ctx = contexts.get(root.querySelector('canvas')!)!;
    expect(ctx.calls.arc).toBeGreaterThan(0);
    hero.destroy();
  });

  test('no graphics context at all: inert, with a warning, and the page untouched', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const root = mount('<section></section>').firstElementChild as HTMLElement;
    const hero = createParticleHero(root);
    expect(hero.mode).toBe('none');
    expect(root.outerHTML).toBe('<section></section>');
    expect(warn).toHaveBeenCalled();
    hero.destroy();
  });
});
