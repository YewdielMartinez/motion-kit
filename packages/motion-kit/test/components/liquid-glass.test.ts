import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createLiquidGlass, radiusFrom, resolveLiquidOptions } from '../../src/components/liquid-glass/engine';
import {
  SURFACES,
  clearMapCache,
  displacementPixels,
  fitBezel,
  isSurface,
  mapResolution,
  mapsFor,
  maxShift,
  refractionProfile,
  shapeKey,
  specularPixels,
  supportsLiquidGlass,
  type GlassShape,
} from '../../src/components/liquid-glass/refraction';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearMapCache();
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (html = '<div class="mk-liquid-glass">Hola</div>') => mount(html).firstElementChild as HTMLElement;
const SHAPE: GlassShape = { width: 120, height: 60, radius: 30, thickness: 48, bezel: 24, ior: 1.9, surface: 'squircle', lightAngle: 60 };

/** A canvas that records nothing but answers like a real 2D one. */
function fakeCanvas() {
  const context = {
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAAA');
}
/** Pretend to be Chromium so the SVG path is chosen. */
function chromium() {
  vi.stubGlobal('CSS', { supports: () => true });
  Object.defineProperty(navigator, 'userAgentData', { configurable: true, value: { brands: [{ brand: 'Chromium' }] } });
}
const notChromium = () => Reflect.deleteProperty(navigator, 'userAgentData');

describe('liquid-glass', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-liquid-glass"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createLiquidGlass(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  describe('refraction maths', () => {
    test('surface profiles go 0 to 1 (convex) or 1 to 0 (concave) across the bezel', () => {
      expect(SURFACES.squircle(0)).toBeCloseTo(0, 6);
      expect(SURFACES.squircle(1)).toBeCloseTo(1, 6);
      expect(SURFACES.circle(0)).toBeCloseTo(0, 6);
      expect(SURFACES.circle(1)).toBeCloseTo(1, 6);
      expect(SURFACES.concave(0)).toBeCloseTo(1, 6);
      expect(SURFACES.concave(1)).toBeCloseTo(0, 6);
      for (let x = 0.05; x < 1; x += 0.05) {
        expect(SURFACES.squircle(x + 0.04)).toBeGreaterThan(SURFACES.squircle(x));
        expect(SURFACES.concave(x + 0.04)).toBeLessThan(SURFACES.concave(x));
        expect(Number.isFinite(SURFACES.lip(x))).toBe(true);
      }
    });

    test('isSurface only accepts the four profiles', () => {
      for (const name of ['squircle', 'circle', 'concave', 'lip']) expect(isSurface(name)).toBe(true);
      for (const name of ['flat', '', 3, null, undefined]) expect(isSurface(name)).toBe(false);
    });

    test('the refraction profile is pure, finite and the requested length', () => {
      const one = refractionProfile(48, 24, 'squircle', 1.9);
      const two = refractionProfile(48, 24, 'squircle', 1.9);
      expect(one).toHaveLength(128);
      expect(Array.from(one)).toEqual(Array.from(two));
      expect(Array.from(one).every(Number.isFinite)).toBe(true);
      expect(refractionProfile(48, 24, 'circle', 1.9, 32)).toHaveLength(32);
    });

    test('air (ior 1) bends nothing; a denser glass bends more', () => {
      const air = refractionProfile(48, 24, 'squircle', 1);
      expect(maxShift(air)).toBeLessThan(1e-6);
      const low = maxShift(refractionProfile(48, 24, 'squircle', 1.2));
      const high = maxShift(refractionProfile(48, 24, 'squircle', 1.9));
      expect(high).toBeGreaterThan(low);
      expect(low).toBeGreaterThan(1e-6);
    });

    test('a thicker glass bends more and ior below 1 is treated as air', () => {
      const thin = maxShift(refractionProfile(10, 24, 'squircle', 1.9));
      const thick = maxShift(refractionProfile(80, 24, 'squircle', 1.9));
      expect(thick).toBeGreaterThan(thin);
      expect(maxShift(refractionProfile(48, 24, 'squircle', 0.4))).toBeLessThan(1e-6);
    });

    test('a custom surface function and an unknown name both work', () => {
      const flat = refractionProfile(48, 24, () => 0.5, 1.9);
      expect(Array.from(flat).every(Number.isFinite)).toBe(true);
      expect(Array.from(refractionProfile(48, 24, 'nope' as never, 1.9))).toEqual(Array.from(refractionProfile(48, 24, 'squircle', 1.9)));
    });

    test('the displacement map is neutral inside and displaced on the rim', () => {
      const geometry = { width: 40, height: 40, radius: 20, bezel: 10 };
      const pixels = displacementPixels(geometry, refractionProfile(48, 10, 'squircle', 1.9));
      expect(pixels).toHaveLength(40 * 40 * 4);
      const at = (x: number, y: number) => Array.from(pixels.slice((y * 40 + x) * 4, (y * 40 + x) * 4 + 4));
      expect(at(20, 20)).toEqual([128, 128, 0, 255]);
      expect(at(0, 0)).toEqual([128, 128, 0, 255]);
      const rimLeft = at(1, 20);
      const rimRight = at(39, 20);
      expect(rimLeft[1]).toBe(128);
      expect(rimLeft[0]).not.toBe(128);
      // Opposite sides push opposite ways.
      expect(rimLeft[0] - 128).toBeCloseTo(-(rimRight[0] - 128), -1);
    });

    test('the displacement map is deterministic', () => {
      const geometry = { width: 30, height: 20, radius: 10, bezel: 6 };
      const profile = refractionProfile(30, 6, 'circle', 1.5);
      expect(Array.from(displacementPixels(geometry, profile))).toEqual(Array.from(displacementPixels(geometry, profile)));
    });

    test('the specular map lights only the rim, and the lit side differs by angle', () => {
      const geometry = { width: 40, height: 40, radius: 20, bezel: 8 };
      const top = specularPixels(geometry, Math.PI / 2);
      const side = specularPixels(geometry, 0);
      const alpha = (data: Uint8ClampedArray, x: number, y: number) => data[(y * 40 + x) * 4 + 3]!;
      expect(alpha(top, 20, 20)).toBe(0);
      // The rim is about a pixel thin: its brightest pixel is one in from the edge.
      expect(alpha(top, 20, 1)).toBeGreaterThan(alpha(top, 1, 20));
      expect(alpha(side, 1, 20)).toBeGreaterThan(alpha(side, 20, 1));
    });

    test('fitBezel keeps the bezel inside the corner and the short side', () => {
      expect(fitBezel({ width: 200, height: 100, radius: 50, bezel: 36 })).toBe(36);
      expect(fitBezel({ width: 200, height: 100, radius: 20, bezel: 36 })).toBe(19);
      expect(fitBezel({ width: 30, height: 30, radius: 15, bezel: 36 })).toBe(14);
      expect(fitBezel({ width: 10, height: 10, radius: 0, bezel: 36 })).toBe(1);
    });

    test('mapResolution caps the pixel count and keeps the aspect', () => {
      expect(mapResolution(100, 50)).toMatchObject({ width: 100, height: 50, factor: 1 });
      const big = mapResolution(1600, 800);
      expect(big.width * big.height).toBeLessThanOrEqual(160_000 + 1600);
      expect(big.width / big.height).toBeCloseTo(2, 1);
      expect(big.factor).toBeLessThan(1);
      expect(mapResolution(1, 1)).toMatchObject({ width: 2, height: 2 });
    });

    test('shapeKey ignores sub-hundredth differences but not real ones', () => {
      expect(shapeKey({ ...SHAPE, width: 120.001 })).toBe(shapeKey(SHAPE));
      expect(shapeKey({ ...SHAPE, ior: 2 })).not.toBe(shapeKey(SHAPE));
      expect(shapeKey({ ...SHAPE, surface: 'lip' })).not.toBe(shapeKey(SHAPE));
    });

    test('mapsFor returns null without a 2D canvas (jsdom) instead of throwing', () => {
      expect(mapsFor(SHAPE)).toBeNull();
    });

    test('mapsFor encodes with a canvas and shares identical shapes', () => {
      fakeCanvas();
      const maps = mapsFor(SHAPE)!;
      expect(maps.displacement).toMatch(/^data:image\/png/);
      expect(maps.specular).toMatch(/^data:image\/png/);
      expect(maps.width).toBe(120);
      expect(maps.height).toBe(60);
      expect(maps.scale).toBeGreaterThan(0);
      expect(mapsFor({ ...SHAPE })).toBe(maps);
      expect(mapsFor({ ...SHAPE, ior: 1.5 })).not.toBe(maps);
    });

    test('mapsFor survives a canvas that throws', () => {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
        throw new Error('no');
      });
      expect(mapsFor(SHAPE)).toBeNull();
    });
  });

  describe('options', () => {
    test('resolveLiquidOptions applies defaults', () => {
      const resolved = resolveLiquidOptions({});
      expect(resolved).toMatchObject({ thickness: 48, bezel: 36, ior: 1.9, blur: 0.6, specularOpacity: 0.6, specularSaturation: 4, scale: 1, lightAngle: 60, surface: 'squircle', fallback: 'auto' });
      expect(resolved.tint).toBeUndefined();
      expect(resolved.tintOpacity).toBeUndefined();
      expect(resolved.radius).toBeUndefined();
    });

    test('resolveLiquidOptions clamps ranges and ignores bad values', () => {
      const resolved = resolveLiquidOptions({
        thickness: 9999,
        bezel: -5,
        ior: 0.2,
        blur: 99,
        specularOpacity: 4,
        scale: Number.NaN,
        surface: 'weird' as never,
        tintOpacity: 3,
        radius: -2,
        fallback: 'force',
      });
      expect(resolved).toMatchObject({ thickness: 400, bezel: 1, ior: 1, blur: 40, specularOpacity: 1, scale: 1, surface: 'squircle', tintOpacity: 1, fallback: 'force' });
      expect(resolved.radius).toBeUndefined();
    });

    test('radiusFrom reads px, percentages and double values, and clamps to half the short side', () => {
      expect(radiusFrom('24px', 200, 100)).toBe(24);
      expect(radiusFrom('50%', 200, 100)).toBe(50);
      expect(radiusFrom('999px 999px', 200, 100)).toBe(50);
      expect(radiusFrom('', 200, 100)).toBe(0);
      expect(radiusFrom('auto', 200, 100)).toBe(0);
    });
  });

  describe('engine', () => {
    test('without Chromium or canvas it uses the blur fallback and does not add an SVG filter', () => {
      notChromium();
      expect(supportsLiquidGlass()).toBe(false);
      const root = setup();
      const glass = createLiquidGlass(root);
      expect(glass.mode).toBe('fallback');
      expect(root.getAttribute('data-mk-liquid')).toBe('fallback');
      expect(root.style.getPropertyValue('--mk-liquid-filter')).toBe('');
      expect(document.querySelector('[data-mk-liquid-svg]')).toBeNull();
      expect(root.style.getPropertyValue('--mk-liquid-frost')).toBe('7.6px');
    });

    test('fallback: "force" stays on the blur path even in Chromium', () => {
      chromium();
      const root = setup();
      const glass = createLiquidGlass(root, { fallback: 'force' });
      expect(glass.mode).toBe('fallback');
      expect(document.querySelector('[data-mk-liquid-svg]')).toBeNull();
    });

    test('Chromium starts in svg mode with a filter and drops to the fallback when there is no canvas', () => {
      chromium();
      const root = setup();
      Object.defineProperty(root, 'offsetWidth', { configurable: true, value: 120 });
      Object.defineProperty(root, 'offsetHeight', { configurable: true, value: 60 });
      const glass = createLiquidGlass(root);
      expect(glass.mode).toBe('svg');
      expect(root.getAttribute('data-mk-liquid')).toBe('svg');
      expect(root.style.getPropertyValue('--mk-liquid-filter')).toMatch(/^url\(#mk-liquid-\d+\)$/);
      expect(document.querySelectorAll('[data-mk-liquid-svg]')).toHaveLength(1);
      glass.refresh();
      expect(glass.mode).toBe('fallback');
      expect(document.querySelector('[data-mk-liquid-svg]')).toBeNull();
      expect(root.style.getPropertyValue('--mk-liquid-filter')).toBe('');
    });

    test('with a canvas the svg filter gets its maps and a displacement scale', () => {
      chromium();
      fakeCanvas();
      const root = setup();
      Object.defineProperty(root, 'offsetWidth', { configurable: true, value: 120 });
      Object.defineProperty(root, 'offsetHeight', { configurable: true, value: 60 });
      const glass = createLiquidGlass(root, { radius: 30, scale: 2 });
      glass.refresh();
      expect(glass.mode).toBe('svg');
      const displace = document.querySelector('feDisplacementMap')!;
      expect(Number(displace.getAttribute('scale'))).toBeGreaterThan(0);
      expect(document.querySelector('feImage')!.getAttribute('href')).toMatch(/^data:image\/png/);
    });

    test('a size that keeps changing rebuilds the maps at most every RESIZE_REBUILD_MS, and always for the final size', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
      try {
        chromium();
        fakeCanvas();
        let resize: () => void = () => {};
        vi.stubGlobal(
          'ResizeObserver',
          class {
            constructor(cb: () => void) {
              resize = cb;
            }
            observe() {}
            disconnect() {}
          },
        );
        const root = setup();
        let width = 160;
        Object.defineProperty(root, 'offsetWidth', { configurable: true, get: () => width });
        Object.defineProperty(root, 'offsetHeight', { configurable: true, value: 34 });
        const glass = createLiquidGlass(root, { radius: 17 });
        vi.advanceTimersByTime(20);
        const encodes = vi.mocked(HTMLCanvasElement.prototype.toDataURL);
        encodes.mockClear();
        // A pill collapsing over ~300 ms: a new width every frame.
        for (let frame = 0; frame < 18; frame++) {
          width = 160 - frame * 7;
          resize();
          vi.advanceTimersByTime(16);
        }
        vi.advanceTimersByTime(200);
        const builds = encodes.mock.calls.length / 2;
        expect(builds).toBeGreaterThan(1);
        expect(builds).toBeLessThanOrEqual(6);
        // The last build used the final size.
        const image = document.querySelector('feImage')!;
        expect(image.getAttribute('width')).toBe(String(width));
        glass.destroy();
      } finally {
        vi.useRealTimers();
      }
    });

    test('setOptions updates tint variables and the filter look in place', () => {
      chromium();
      fakeCanvas();
      const root = setup();
      Object.defineProperty(root, 'offsetWidth', { configurable: true, value: 120 });
      Object.defineProperty(root, 'offsetHeight', { configurable: true, value: 60 });
      const glass = createLiquidGlass(root, { tint: '#f00', tintOpacity: 0.3, blur: 2 });
      glass.refresh();
      expect(root.style.getPropertyValue('--mk-liquid-tint')).toBe('#f00');
      expect(root.style.getPropertyValue('--mk-liquid-tint-opacity')).toBe('0.3');
      const before = document.querySelector('feDisplacementMap')!.getAttribute('scale');
      glass.setOptions({ tint: undefined, tintOpacity: undefined, scale: 2, blur: 4 });
      expect(root.style.getPropertyValue('--mk-liquid-tint')).toBe('');
      expect(root.style.getPropertyValue('--mk-liquid-tint-opacity')).toBe('');
      expect(document.querySelector('feGaussianBlur')!.getAttribute('stdDeviation')).toBe('4');
      expect(Number(document.querySelector('feDisplacementMap')!.getAttribute('scale'))).toBeCloseTo(Number(before) * 2, 1);
      glass.setOptions({ fallback: 'force' });
      expect(glass.mode).toBe('fallback');
      expect(document.querySelector('[data-mk-liquid-svg]')).toBeNull();
    });

    test('destroy() removes the svg filter and the variables', () => {
      chromium();
      const root = setup();
      const before = root.outerHTML;
      const glass = createLiquidGlass(root, { tint: '#0f0' });
      glass.destroy();
      expect(document.querySelector('[data-mk-liquid-svg]')).toBeNull();
      expect(root.outerHTML).toBe(before);
      expect(() => glass.setOptions({ blur: 3 })).not.toThrow();
    });

    test('a button press does not throw and respects disabled', () => {
      const root = setup('<button class="mk-liquid-glass mk-liquid-glass--button">Guardar</button>');
      const glass = createLiquidGlass(root);
      expect(() => root.click()).not.toThrow();
      (root as HTMLButtonElement).disabled = true;
      expect(() => root.dispatchEvent(new MouseEvent('click', { bubbles: true }))).not.toThrow();
      glass.destroy();
    });

    test('a null root returns an inert instance', () => {
      const glass = createLiquidGlass(null);
      expect(glass.mode).toBe('fallback');
      expect(() => {
        glass.setOptions({ blur: 3 });
        glass.refresh();
        glass.moveTo(1, 2);
        glass.destroy();
      }).not.toThrow();
    });
  });

  describe('movable lens', () => {
    function lens(options = {}) {
      media.reduced = true;
      const host = mount('<div id="area"><div class="mk-liquid-glass">Lente</div></div>');
      const area = host.firstElementChild as HTMLElement;
      const root = area.firstElementChild as HTMLElement;
      const rect = (left: number, top: number, width: number, height: number) => () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;
      area.getBoundingClientRect = rect(0, 0, 400, 300);
      Object.defineProperty(area, 'clientWidth', { configurable: true, value: 400 });
      Object.defineProperty(area, 'clientHeight', { configurable: true, value: 300 });
      // The lens is drawn where its translate puts it, as in a browser.
      root.getBoundingClientRect = () => {
        const [x, y] = (root.style.translate || '0px 0px').split(' ').map(Number.parseFloat);
        return rect(100 + x!, 100 + y!, 50, 50)();
      };
      const glass = createLiquidGlass(root, { movable: true, ...options });
      return { root, glass };
    }
    const key = (el: Element, k: string, shiftKey = false) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }));
    const pointer = (el: Element, type: string, x: number, y: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      el.dispatchEvent(event);
    };

    test('is focusable, named and described as a draggable lens', () => {
      const { root } = lens({ label: 'Lupa' });
      expect(root.getAttribute('tabindex')).toBe('0');
      expect(root.getAttribute('role')).toBe('group');
      expect(root.getAttribute('aria-label')).toBe('Lupa');
      expect(root.getAttribute('aria-roledescription')).toBe('lente arrastrable');
      expect(root.hasAttribute('data-mk-liquid-drag')).toBe(true);
    });

    test('uses the default label and keeps an authored one', () => {
      expect(lens().root.getAttribute('aria-label')).toBe('Lente de cristal');
      const host = mount('<div><div aria-label="Mia"></div></div>');
      const root = host.firstElementChild!.firstElementChild as HTMLElement;
      createLiquidGlass(root, { movable: true });
      expect(root.getAttribute('aria-label')).toBe('Mia');
    });

    test('arrow keys move it 8 px (32 with Shift), emit mk:move and call onMove', () => {
      const onMove = vi.fn();
      const { root, glass } = lens({ onMove });
      const moves: Array<{ x: number; y: number }> = [];
      root.addEventListener('mk:move', (e) => moves.push((e as CustomEvent).detail));
      key(root, 'ArrowRight');
      expect(glass.position).toEqual({ x: 8, y: 0 });
      key(root, 'ArrowDown', true);
      expect(glass.position).toEqual({ x: 8, y: 32 });
      key(root, 'ArrowLeft');
      key(root, 'ArrowUp');
      expect(glass.position).toEqual({ x: 0, y: 24 });
      expect(moves).toHaveLength(4);
      expect(moves[0]).toEqual({ x: 8, y: 0 });
      expect(onMove).toHaveBeenCalledTimes(4);
      expect(root.style.translate).toBe('0px 24px');
    });

    test('stays inside its container', () => {
      const { root, glass } = lens();
      for (let i = 0; i < 10; i++) key(root, 'ArrowLeft', true);
      expect(glass.position.x).toBe(-100);
      glass.moveTo(0, 0, true);
      for (let i = 0; i < 20; i++) key(root, 'ArrowRight', true);
      expect(glass.position.x).toBe(250);
    });

    test('a non-arrow key does nothing; moveTo positions it directly', () => {
      const { root, glass } = lens();
      const event = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
      root.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(glass.position).toEqual({ x: 0, y: 0 });
      glass.moveTo(12.345, -7, true);
      expect(glass.position).toEqual({ x: 12.345, y: -7 });
      expect(root.style.translate).toBe('12.35px -7px');
    });

    test('dragging with the pointer follows it, marks data-mk-dragging, and emits mk:move on release', () => {
      const { root, glass } = lens();
      const moves: unknown[] = [];
      root.addEventListener('mk:move', (e) => moves.push((e as CustomEvent).detail));
      pointer(root, 'pointerdown', 120, 120);
      expect(root.hasAttribute('data-mk-dragging')).toBe(true);
      pointer(root, 'pointermove', 150, 130);
      expect(glass.position).toEqual({ x: 30, y: 10 });
      pointer(root, 'pointerup', 150, 130);
      expect(root.hasAttribute('data-mk-dragging')).toBe(false);
      expect(moves).toEqual([{ x: 30, y: 10 }]);
    });

    test('destroy() restores the lens attributes', () => {
      const { root, glass } = lens();
      glass.destroy();
      expect(root.hasAttribute('tabindex')).toBe(false);
      expect(root.hasAttribute('role')).toBe(false);
      expect(root.hasAttribute('data-mk-liquid-drag')).toBe(false);
      key(root, 'ArrowRight');
      expect(glass.position.x).toBe(0);
    });
  });
});

describe('liquid-glass: isSurface', () => {
  test('takes own surfaces only, not Object.prototype keys', () => {
    expect(isSurface('squircle')).toBe(true);
    expect(isSurface('toString')).toBe(false);
    expect(isSurface('constructor')).toBe(false);
  });
});
