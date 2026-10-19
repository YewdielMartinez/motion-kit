import { afterEach, describe, expect, test, vi } from 'vitest';
import { createLiquidBlend, createMatcap, createShaderBlur, createShaderGrain } from '../../src/gl';
import { mount } from '../helpers';
import { media } from '../setup';

function fakeGL() {
  let resource = 0;
  return {
    VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, COMPILE_STATUS: 35713, LINK_STATUS: 35714,
    ARRAY_BUFFER: 34962, STATIC_DRAW: 35044, FLOAT: 5126, TEXTURE_2D: 3553, TEXTURE0: 33984,
    TEXTURE_MIN_FILTER: 10241, TEXTURE_MAG_FILTER: 10240, LINEAR: 9729, TEXTURE_WRAP_S: 10242,
    TEXTURE_WRAP_T: 10243, CLAMP_TO_EDGE: 33071, RGBA: 6408, UNSIGNED_BYTE: 5121, TRIANGLES: 4, UNPACK_FLIP_Y_WEBGL: 37440,
    createShader: vi.fn(() => ({ id: ++resource })), shaderSource: vi.fn(), compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true), getShaderInfoLog: vi.fn(() => ''), deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({ id: ++resource })), attachShader: vi.fn(), linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true), getProgramInfoLog: vi.fn(() => ''), deleteProgram: vi.fn(), useProgram: vi.fn(),
    createBuffer: vi.fn(() => ({ id: ++resource })), bindBuffer: vi.fn(), bufferData: vi.fn(), deleteBuffer: vi.fn(),
    getAttribLocation: vi.fn(() => 0), enableVertexAttribArray: vi.fn(), vertexAttribPointer: vi.fn(),
    getUniformLocation: vi.fn((_program: unknown, name: string) => ({ name })), uniform1f: vi.fn(), uniform1i: vi.fn(), uniform2f: vi.fn(),
    createTexture: vi.fn(() => ({ id: ++resource })), bindTexture: vi.fn(), texParameteri: vi.fn(),
    texImage2D: vi.fn(), activeTexture: vi.fn(), pixelStorei: vi.fn(), deleteTexture: vi.fn(),
    viewport: vi.fn(), drawArrays: vi.fn(),
  };
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ''; media.reduced = false; });

describe('v0.9 optional shaders', () => {
  test.each([createLiquidBlend, createMatcap, createShaderGrain, createShaderBlur])('no GPU leaves the original HTML available', (factory) => {
    const root = mount('<div><img alt="Paisaje" src="scene.png"></div>').firstElementChild as HTMLElement;
    const original = root.outerHTML;
    const effect = factory(root);
    expect(effect.mode).toBe('none');
    expect(root.outerHTML).toBe(original);
    effect.setProgress(0.5);
    effect.destroy();
  });

  test('allocates, resizes with capped DPR, draws once for reduced motion and releases all GPU objects', () => {
    media.reduced = true;
    const gl = fakeGL();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as WebGLRenderingContext);
    vi.stubGlobal('devicePixelRatio', 3);
    const root = mount('<div class="scene"></div>').firstElementChild as HTMLElement;
    root.getBoundingClientRect = () => new DOMRect(0, 0, 400, 240);
    const effect = createMatcap(root);
    expect(effect.mode).toBe('webgl');
    expect(root.querySelector('canvas')!.width).toBe(600);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    effect.setAmount(0.2);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    effect.destroy();
    effect.destroy();
    expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
    expect(gl.deleteShader).toHaveBeenCalledTimes(2);
    expect(gl.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(gl.deleteTexture).toHaveBeenCalledTimes(2);
    expect(root.outerHTML).toBe('<div class="scene"></div>');
    vi.unstubAllGlobals();
  });

  test('shader compilation failure releases partial resources and keeps HTML visible', () => {
    const gl = fakeGL();
    gl.getShaderParameter.mockReturnValue(false);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as WebGLRenderingContext);
    const root = mount('<div>Fallback</div>').firstElementChild as HTMLElement;
    const effect = createShaderGrain(root);
    expect(effect.mode).toBe('none');
    expect(gl.deleteShader).toHaveBeenCalledTimes(1);
    expect(root.outerHTML).toBe('<div>Fallback</div>');
    effect.destroy();
  });

  test('context loss reveals fallback, restoration rebuilds resources, destroy prevents later restoration', () => {
    const gl = fakeGL();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as WebGLRenderingContext);
    const root = mount('<div>Fallback</div>').firstElementChild as HTMLElement;
    const effect = createMatcap(root);
    const canvas = root.querySelector('canvas')!;
    const lost = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    expect(effect.mode).toBe('none');
    expect(canvas.hidden).toBe(true);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(effect.mode).toBe('webgl');
    effect.destroy();
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(gl.createProgram).toHaveBeenCalledTimes(2);
  });

  test('waits for image loading, uploads two textures and clamps manual progress', () => {
    const gl = fakeGL();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as WebGLRenderingContext);
    const root = mount('<div><img alt="Paisaje"></div>').firstElementChild as HTMLElement;
    const image = root.querySelector('img')!;
    let loaded = false;
    Object.defineProperties(image, {
      complete: { get: () => loaded },
      naturalWidth: { get: () => loaded ? 800 : 0 },
      naturalHeight: { get: () => loaded ? 600 : 0 },
    });
    const effect = createLiquidBlend(root);
    const canvas = root.querySelector('canvas')!;
    expect(canvas.hidden).toBe(true);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    loaded = true;
    image.dispatchEvent(new Event('load'));
    expect(canvas.hidden).toBe(false);
    expect(gl.texImage2D.mock.calls.filter((args) => args.at(-1) === image)).toHaveLength(2);
    effect.setProgress(4);
    expect(gl.uniform1f).toHaveBeenCalledWith(expect.objectContaining({ name: 'uProgress' }), 1);
    image.dispatchEvent(new Event('error'));
    expect(canvas.hidden).toBe(true);
    expect(effect.mode).toBe('none');
    effect.destroy();
  });
});
