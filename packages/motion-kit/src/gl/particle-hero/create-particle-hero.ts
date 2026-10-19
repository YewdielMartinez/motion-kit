import { whileVisible } from '../../core/loop';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { warnOnce, type Instance } from '../../core/types';
import { fullscreenVertex, pointsFragment, pointsVertex, simulationFragment } from './shaders';

/*
 * iyo.ai's hero, adapted: a cloud of points simulated on the GPU (two RGBA32F
 * textures, position + velocity, ping-pong) that settles on the zero lines of a
 * shifting interference pattern — Chladni modes from [3, 5, 7] every 6–12 s, a
 * frequency of 20–45 every 5–10 s, a distortion tween of 1.2–3 s — while part of
 * the points (40–80 %, eased) leave to draw a word, then return. The pointer
 * pushes them away in proportion to its speed. It fades in over 1 s after 0.3 s.
 *
 * iyo runs 1 638 400 points on Three.js with its own word pictures; this is a
 * smaller own implementation (size² points, 16 384 by default) with words drawn
 * locally. Without WebGL2 float targets it falls back to ~1800 points on a 2D
 * canvas; with no canvas at all it does nothing. Reduced motion draws one still
 * frame. The canvas is decorative (aria-hidden): the hero's text lives in HTML.
 */

export type ParticleHeroMode = 'webgl2' | 'canvas2d' | 'none';

export interface ParticleHeroOptions {
  /** Words the points draw in turn. */
  words?: string[];
  /** The state texture's side: size² points (32–256). */
  size?: number;
  /** Point size in CSS pixels (1–8). */
  pointSize?: number;
  /** RGB, 0–1 each. */
  color?: [number, number, number];
  seed?: number;
  /** Skip WebGL (to try the fallback). */
  forceFallback?: boolean;
  onMode?: (mode: ParticleHeroMode) => void;
}

export interface ParticleHeroInstance extends Instance {
  readonly mode: ParticleHeroMode;
  /** Draw this word next (the cycle carries on afterwards). */
  setWord(word: string): void;
  /** Share of points on the word, 0–1; null gives control back to the cycle. */
  setTextureMix(value: number | null): void;
  /** Base field: 0 circles, 1 grid, 2 squares. */
  setPattern(value: number): void;
  pause(): void;
  resume(): void;
}

interface State {
  time: number;
  dt: number;
  mix: number;
  frequency: number;
  distortion: number;
  noise: number;
  jitter: number;
  m: number;
  n: number;
  mouseX: number;
  mouseY: number;
  mouseSpeed: number;
  pattern: number;
  aspect: number;
  dpr: number;
  opacity: number;
}

interface Renderer {
  mode: Exclude<ParticleHeroMode, 'none'>;
  render(state: State, steps?: number): void;
  setMask(data: Float32Array): void;
  destroy(): void;
}

const instances = new WeakMap<HTMLElement, ParticleHeroInstance>();
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** power2.inOut-like cubic. */
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Points sampled from the dark pixels of a word drawn on a 640 × 320 canvas (iyo: red < 120). */
function wordMask(word: string, count: number, rng: () => number) {
  const result = new Float32Array(count * 4);
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const dark: Array<[number, number]> = [];
  if (ctx) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 640, 320);
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 140;
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    while (ctx.measureText(word).width > 590 && size > 16) {
      size -= 4;
      ctx.font = `600 ${size}px system-ui, sans-serif`;
    }
    ctx.fillText(word, 320, 160);
    const pixels = ctx.getImageData(0, 0, 640, 320).data;
    for (let y = 0; y < 320; y += 2) for (let x = 0; x < 640; x += 2) if (pixels[(y * 640 + x) * 4]! < 120) dark.push([x, y]);
  }
  for (let i = 0; i < count; i++) {
    const [x, y] = dark.length ? dark[Math.floor(rng() * dark.length)]! : [320, 160];
    result[i * 4] = (x / 640 - 0.5) * 1.75 + (rng() - 0.5) * 0.004;
    result[i * 4 + 1] = (0.5 - y / 320) * 0.9 + (rng() - 0.5) * 0.004;
  }
  return result;
}

function gpuRenderer(
  canvas: HTMLCanvasElement,
  size: number,
  pointSize: number,
  color: number[],
  initial: Float32Array,
  mask: Float32Array,
): Renderer {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance', premultipliedAlpha: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('WebGL2 float render targets unavailable');
  const releases: Array<() => void> = [];
  const release = () => {
    for (const fn of releases.reverse()) fn();
    releases.length = 0;
  };
  try {
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      releases.push(() => gl.deleteShader(s));
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const program = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      releases.push(() => gl.deleteProgram(p));
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'program');
      return p;
    };
    const texture = (data: Float32Array) => {
      const tex = gl.createTexture()!;
      releases.push(() => gl.deleteTexture(tex));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, size, size, 0, gl.RGBA, gl.FLOAT, data);
      return tex;
    };
    const sim = program(fullscreenVertex, simulationFragment);
    const draw = program(pointsVertex, pointsFragment);
    const states = [texture(initial), texture(initial)];
    const maskTexture = texture(mask);
    const buffers = states.map((tex) => {
      const fb = gl.createFramebuffer()!;
      releases.push(() => gl.deleteFramebuffer(fb));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('incomplete float framebuffer');
      return fb;
    });
    const vao = gl.createVertexArray()!;
    releases.push(() => gl.deleteVertexArray(vao));
    const uniforms = (p: WebGLProgram, names: string[]) => Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(p, name)]));
    const simU = uniforms(sim, [
      'uState',
      'uMask',
      'uTime',
      'uDt',
      'uMix',
      'uFrequency',
      'uDistortion',
      'uNoise',
      'uJitter',
      'uMouseSpeed',
      'uAspect',
      'uModes',
      'uMouse',
      'uPattern',
    ]);
    const drawU = uniforms(draw, ['uState', 'uSize', 'uAspect', 'uDpr', 'uPointSize', 'uColor', 'uOpacity']);
    const bind = (unit: number, tex: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    };
    let read = 0;
    return {
      mode: 'webgl2',
      render(s, steps = 1) {
        gl.bindVertexArray(vao);
        gl.disable(gl.BLEND);
        gl.useProgram(sim);
        gl.uniform1i(simU.uState!, 0);
        gl.uniform1i(simU.uMask!, 1);
        gl.uniform1f(simU.uTime!, s.time);
        gl.uniform1f(simU.uDt!, s.dt);
        gl.uniform1f(simU.uMix!, s.mix);
        gl.uniform1f(simU.uFrequency!, s.frequency);
        gl.uniform1f(simU.uDistortion!, s.distortion);
        gl.uniform1f(simU.uNoise!, s.noise);
        gl.uniform1f(simU.uJitter!, s.jitter);
        gl.uniform1f(simU.uMouseSpeed!, s.mouseSpeed);
        gl.uniform1f(simU.uAspect!, s.aspect);
        gl.uniform2f(simU.uModes!, s.m, s.n);
        gl.uniform2f(simU.uMouse!, s.mouseX, s.mouseY);
        gl.uniform1i(simU.uPattern!, s.pattern);
        bind(1, maskTexture);
        for (let i = 0; i < steps; i++) {
          bind(0, states[read]!);
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[1 - read]!);
          gl.viewport(0, 0, size, size);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          read = 1 - read;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(draw);
        bind(0, states[read]!);
        gl.uniform1i(drawU.uState!, 0);
        gl.uniform1i(drawU.uSize!, size);
        gl.uniform1f(drawU.uAspect!, s.aspect);
        gl.uniform1f(drawU.uDpr!, s.dpr);
        gl.uniform1f(drawU.uPointSize!, pointSize);
        gl.uniform3fv(drawU.uColor!, color);
        gl.uniform1f(drawU.uOpacity!, s.opacity);
        gl.enable(gl.BLEND);
        // RGB premultiplied, coverage accumulated once, for the page's compositing.
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS, 0, size * size);
      },
      setMask(data) {
        bind(1, maskTexture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, size, size, gl.RGBA, gl.FLOAT, data);
      },
      destroy: release,
    };
  } catch (error) {
    release();
    throw error;
  }
}

/** ~1800 points eased toward a breathing circle or the word: no Chladni field. */
function canvasRenderer(
  canvas: HTMLCanvasElement,
  size: number,
  pointSize: number,
  color: number[],
  initial: Float32Array,
  mask: Float32Array,
): Renderer {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2D context');
  const stride = Math.max(1, Math.floor((size * size) / 1800));
  const ids: number[] = [];
  for (let i = 0; i < size * size; i += stride) ids.push(i);
  const points = Float32Array.from(initial);
  let target = mask;
  const rgb = color.map((c) => Math.round(c * 255)).join(',');
  return {
    mode: 'canvas2d',
    setMask(data) {
      target = data;
    },
    render(s, steps = 1) {
      for (let step = 0; step < steps; step++)
        for (const i of ids) {
          const o = i * 4;
          const angle = i * 2.3999632297;
          const radius = 0.3 + 0.52 * Math.sin(angle * 0.025 + s.time * 0.07);
          let x = Math.cos(angle) * radius;
          let y = Math.sin(angle) * radius;
          if (((i * 137) % 1000) / 1000 < s.mix) {
            x = target[o]!;
            y = target[o + 1]!;
          }
          points[o] = points[o]! + (x - points[o]!) * 0.075;
          points[o + 1] = points[o + 1]! + (y - points[o + 1]!) * 0.075;
        }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = `rgba(${rgb},${0.4 * s.opacity})`;
      for (const i of ids) {
        const x = (points[i * 4]! * 0.5 + 0.5) * canvas.width;
        const y = (0.5 - points[i * 4 + 1]! * 0.5) * canvas.height;
        ctx.beginPath();
        ctx.arc(x, y, pointSize * s.dpr * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    destroy() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}

const NONE: ParticleHeroInstance = {
  mode: 'none',
  setWord() {},
  setTextureMix() {},
  setPattern() {},
  pause() {},
  resume() {},
  destroy() {},
};

export function createParticleHero(root: HTMLElement | null, options: ParticleHeroOptions = {}): ParticleHeroInstance {
  if (!root) {
    warnOnce('particle-hero: missing element');
    return NONE;
  }
  const existing = instances.get(root);
  if (existing) return existing;
  const t = TIMING.particleHero;
  const rng = random(options.seed ?? 1907);
  const size = Math.round(clamp(options.size ?? t.size, 32, 256));
  const pointSize = clamp(options.pointSize ?? t.pointSize, 1, 8);
  const color = options.color ?? [1, 1, 1];
  const words = options.words?.length ? options.words.map(String) : ['CREATE', 'NATURAL', 'IDEAS'];
  const count = size * size;
  const still = reduced();

  const initial = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    initial[i * 4] = (rng() - 0.5) * 1.7;
    initial[i * 4 + 1] = (rng() - 0.5) * 1.7;
  }
  let mask = wordMask(words[0]!, count, rng);

  const makeCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.className = 'mk-particle-hero__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  };
  let canvas = makeCanvas();
  let renderer: Renderer | null = null;
  if (!options.forceFallback) {
    try {
      renderer = gpuRenderer(canvas, size, pointSize, color, initial, mask);
    } catch {
      canvas = makeCanvas();
    }
  }
  if (!renderer) {
    try {
      renderer = canvasRenderer(canvas, size, pointSize, color, initial, mask);
    } catch {
      warnOnce('particle-hero: no WebGL2 and no 2D canvas — nothing drawn');
      return NONE;
    }
  }
  const draw = renderer;

  const scope = createScope();
  if (!root.classList.contains('mk-particle-hero')) {
    root.classList.add('mk-particle-hero');
    scope.add(() => {
      root.classList.remove('mk-particle-hero');
      if (root.getAttribute('class') === '') root.removeAttribute('class');
    });
  }
  root.append(canvas);
  scope.add(() => canvas.remove());
  scope.attr(root, 'data-mk-mode', draw.mode);
  scope.add(() => draw.destroy());

  const state: State = {
    time: 0,
    dt: 1 / 60,
    mix: still ? 0.8 : 0,
    frequency: 35,
    distortion: 2.4,
    noise: 0.2,
    jitter: 0.08,
    m: 3,
    n: 5,
    mouseX: 9,
    mouseY: 9,
    mouseSpeed: 0,
    pattern: 0,
    aspect: 1,
    dpr: 1,
    opacity: still ? 1 : 0,
  };
  let paused = false;
  let age = 0;
  let wordIndex = 0;
  let manualMix: number | null = null;
  let nextFrequency = 5;
  let nextModes = 6;
  let distortion = { from: 2.4, to: rng() * 5, start: 0, end: 2.5 };
  // Word cycle: points gather on the word, shift share, leave, next word.
  let cycle = { stage: 0, start: 0, duration: 4.2, from: 0, to: 0.65 };
  let pointer = { x: 9, y: 9 };
  let previous = { x: 9, y: 9 };

  const drawStill = () => {
    state.opacity = 1;
    state.mix = manualMix ?? 0.8;
    state.mouseSpeed = 0;
    state.dt = 1 / 60;
    draw.render(state, t.stillSteps);
  };
  const isStill = () => still || paused;
  const resize = () => {
    const box = root.getBoundingClientRect();
    const w = Math.max(1, box.width);
    const h = Math.max(1, box.height);
    state.dpr = Math.min(window.devicePixelRatio || 1, t.maxDpr);
    state.aspect = w / h;
    canvas.width = Math.round(w * state.dpr);
    canvas.height = Math.round(h * state.dpr);
    if (isStill()) drawStill();
  };
  const setWord = (word: string) => {
    if (scope.disposed) return;
    mask = wordMask(String(word), count, rng);
    draw.setMask(mask);
    if (isStill()) drawStill();
  };

  const tick = (frames: number) => {
    if (paused || scope.disposed) return;
    const dt = clamp(frames / 60, 0, 0.05);
    age += dt;
    state.time = age * 4;
    state.dt = dt;
    state.opacity = clamp((age - t.fadeDelay) / t.fadeIn, 0, 1);
    state.mouseX = mix(state.mouseX, pointer.x, 0.1);
    state.mouseY = mix(state.mouseY, pointer.y, 0.1);
    const speed = Math.min(Math.hypot(state.mouseX - previous.x, state.mouseY - previous.y) * 5, 1);
    state.mouseSpeed = mix(state.mouseSpeed, speed, 0.2);
    previous = { x: state.mouseX, y: state.mouseY };
    if (age >= nextFrequency) {
      state.frequency = 20 + rng() * 25;
      state.jitter = rng() * 0.3;
      state.noise = rng() * 0.5;
      nextFrequency = age + 5 + rng() * 5;
    }
    if (age >= nextModes) {
      const modes = [3, 5, 7];
      state.m = modes[Math.floor(rng() * 3)]!;
      state.n = modes[Math.floor(rng() * 3)]!;
      nextModes = age + 6 + rng() * 6;
    }
    if (age >= distortion.end) distortion = { from: state.distortion, to: rng() * 5, start: age, end: age + 1.2 + rng() * 1.8 };
    state.distortion = mix(
      distortion.from,
      distortion.to,
      inOut(clamp((age - distortion.start) / (distortion.end - distortion.start), 0, 1)),
    );
    if (age - cycle.start >= cycle.duration) {
      const stage = (cycle.stage + 1) % 3;
      cycle = { stage, start: age, from: cycle.to, to: 0, duration: 2 + rng() };
      if (stage === 0) {
        wordIndex = (wordIndex + 1) % words.length;
        setWord(words[wordIndex]!);
      }
      if (stage !== 2) {
        cycle.to = 0.4 + rng() * 0.4;
        cycle.duration = 2 + rng() * 2;
      }
    }
    state.mix = manualMix ?? mix(cycle.from, cycle.to, inOut(clamp((age - cycle.start) / cycle.duration, 0, 1)));
    draw.render(state);
  };

  scope.on(
    root,
    'pointermove',
    (event) => {
      const box = root.getBoundingClientRect();
      const e = event as PointerEvent;
      pointer = {
        x: (((e.clientX - box.left) / Math.max(box.width, 1)) * 2 - 1) * Math.max(state.aspect, 1),
        y: 1 - ((e.clientY - box.top) / Math.max(box.height, 1)) * 2,
      };
    },
    { passive: true },
  );
  scope.on(root, 'pointerleave', () => (pointer = { x: 9, y: 9 }), { passive: true });
  scope.on(canvas, 'webglcontextlost', (event) => {
    event.preventDefault();
    paused = true;
    scope.attr(root, 'data-mk-mode', 'context-lost');
  });
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(resize)).observe(root);
  else scope.on(window, 'resize', resize);
  // The shared ticker runs while the hero is near the screen and the tab is visible.
  if (!still) scope.add(whileVisible(root, tick, '100px'));

  const instance: ParticleHeroInstance = {
    mode: draw.mode,
    setWord,
    setTextureMix(value) {
      if (scope.disposed) return;
      manualMix = value === null ? null : clamp(Number(value) || 0, 0, 1);
      if (isStill()) drawStill();
    },
    setPattern(value) {
      if (scope.disposed) return;
      state.pattern = clamp(Math.round(Number(value) || 0), 0, 2);
      if (isStill()) drawStill();
    },
    pause() {
      if (!scope.disposed) paused = true;
    },
    resume() {
      if (scope.disposed) return;
      paused = false;
      if (still) drawStill();
    },
    destroy() {
      if (scope.disposed) return;
      scope.dispose();
      instances.delete(root);
    },
  };
  instances.set(root, instance);
  resize();
  if (still) drawStill();
  options.onMode?.(draw.mode);
  return instance;
}
