import { whileVisible } from '../../core/loop';
import { clamp } from '../../core/math';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { fragmentHeader, fullscreenVertex } from './shaders';

export interface ShaderEffectOptions {
  images?: HTMLImageElement[];
  progress?: number;
  amount?: number;
  maxDpr?: number;
}
export interface ShaderEffectInstance extends Instance {
  readonly mode: 'webgl' | 'none';
  setProgress(progress: number): void;
  setAmount(amount: number): void;
  pause(): void;
  resume(): void;
}

interface Renderer {
  draw(time: number, progress: number, amount: number): void;
  upload(): boolean;
  destroy(): void;
}

function createRenderer(canvas: HTMLCanvasElement, fragment: string, images: HTMLImageElement[]): Renderer {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL unavailable');
  const releases: Array<() => void> = [];
  const destroy = () => { releases.splice(0).reverse().forEach((release) => release()); };
  try {
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Shader allocation failed');
      releases.push(() => gl.deleteShader(shader));
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, fullscreenVertex);
    const pixel = compile(gl.FRAGMENT_SHADER, fragmentHeader + fragment);
    const program = gl.createProgram();
    if (!program) throw new Error('Program allocation failed');
    releases.push(() => gl.deleteProgram(program));
    gl.attachShader(program, vertex);
    gl.attachShader(program, pixel);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error('Buffer allocation failed');
    releases.push(() => gl.deleteBuffer(buffer));
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    const names = ['uSize', 'uImageSize0', 'uImageSize1', 'uTime', 'uProgress', 'uAmount', 'uImage0', 'uImage1', 'uHasImage'] as const;
    const uniforms = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
    const textures = [0, 1].map((index) => {
      const texture = gl.createTexture();
      if (!texture) throw new Error('Texture allocation failed');
      releases.push(() => gl.deleteTexture(texture));
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([26, 40, 55, 255]));
      gl.uniform1i(uniforms[`uImage${index}`]!, index);
      return texture;
    });
    const upload = () => {
      if (images.some((image) => !image.complete || !image.naturalWidth)) return false;
      gl.useProgram(program);
      images.slice(0, 2).forEach((image, index) => {
        gl.activeTexture(gl.TEXTURE0 + index);
        gl.bindTexture(gl.TEXTURE_2D, textures[index]!);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      });
      return true;
    };
    return {
      upload,
      draw(time, progress, amount) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(program);
        gl.uniform2f(uniforms.uSize!, canvas.width, canvas.height);
        [0, 1].forEach((index) => gl.uniform2f(uniforms[`uImageSize${index}`]!, images[index]?.naturalWidth || 1, images[index]?.naturalHeight || 1));
        gl.uniform1f(uniforms.uTime!, time);
        gl.uniform1f(uniforms.uProgress!, progress);
        gl.uniform1f(uniforms.uAmount!, amount);
        gl.uniform1f(uniforms.uHasImage!, images.length ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy,
    };
  } catch (error) {
    destroy();
    throw error;
  }
}

export function createShaderEffect(root: HTMLElement | null, fragment: string, options: ShaderEffectOptions = {}): ShaderEffectInstance {
  if (!root) return inert({ mode: 'none' as const, setProgress() {}, setAmount() {}, pause() {}, resume() {} });
  const scope = createScope();
  const canvas = document.createElement('canvas');
  canvas.className = 'mk-shader__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  const images = (options.images ?? [...root.querySelectorAll('img')]).slice(0, 2);
  if (images.length === 1) images.push(images[0]!);
  let renderer: Renderer | null = null;
  let mode: ShaderEffectInstance['mode'] = 'none';
  let progress = clamp(options.progress ?? 0, 0, 1);
  let amount = clamp(options.amount ?? 1, 0, 100);
  let time = 0;
  let paused = false;
  let ready = false;
  const draw = () => {
    if (!scope.disposed && ready && renderer && mode === 'webgl') renderer.draw(time, progress, amount);
  };
  const fallback = () => {
    mode = 'none';
    ready = false;
    canvas.hidden = true;
  };
  const load = () => {
    if (scope.disposed || !renderer) return;
    try {
      ready = renderer.upload();
      canvas.hidden = !ready;
      if (ready) mode = 'webgl';
      draw();
    } catch { fallback(); }
  };
  const resize = (render = true) => {
    if (scope.disposed) return;
    const rect = root.getBoundingClientRect();
    const dpr = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, Math.max(0.5, options.maxDpr ?? 1.5));
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    if (render) draw();
  };
  const initialize = () => {
    renderer?.destroy();
    renderer = null;
    try {
      renderer = createRenderer(canvas, fragment, images);
      mode = 'webgl';
      resize(false);
      load();
      return true;
    } catch { fallback(); return false; }
  };
  if (!initialize()) { scope.dispose(); return inert({ mode: 'none' as const, setProgress() {}, setAmount() {}, pause() {}, resume() {} }); }
  scope.attr(root, 'class', `${root.className} mk-shader`.trim());
  root.append(canvas);
  scope.add(() => { renderer?.destroy(); renderer = null; canvas.remove(); mode = 'none'; });
  images.forEach((image) => {
    scope.on(image, 'load', load);
    scope.on(image, 'error', fallback);
  });
  scope.on(canvas, 'webglcontextlost', (event) => { event.preventDefault(); fallback(); });
  scope.on(canvas, 'webglcontextrestored', initialize);
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(() => resize())).observe(root);
  scope.on(window, 'resize', () => resize());
  if (!reduced()) scope.add(whileVisible(root, (dt) => {
    if (paused || document.hidden || mode === 'none') return;
    time += dt / 60;
    draw();
  }));
  return {
    get mode() { return mode; },
    setProgress(value) { if (scope.disposed || !Number.isFinite(value)) return; progress = clamp(value, 0, 1); draw(); },
    setAmount(value) { if (scope.disposed || !Number.isFinite(value)) return; amount = clamp(value, 0, 100); draw(); },
    pause() { paused = true; },
    resume() { paused = false; },
    destroy: () => scope.dispose(),
  };
}
