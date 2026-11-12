// node --test test/dot-grid.test.mjs  (Node >= 22.18 strips the .ts types)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

/* Minimal browser: manual rAF / timers / IntersectionObserver, a counting 2D context. */
let frames;
let timers;
let observers;
let listeners;
let docListeners;
let rectReads;

const target = (map) => ({
  addEventListener(type, fn, opts) {
    (map[type] ??= []).push(fn);
    opts?.signal?.addEventListener('abort', () => (map[type] = map[type].filter((f) => f !== fn)));
  },
});

function setup() {
  frames = new Map();
  timers = new Map();
  observers = [];
  listeners = {};
  docListeners = {};
  rectReads = 0;
  let id = 0;
  globalThis.requestAnimationFrame = (fn) => (frames.set(++id, fn), id);
  globalThis.cancelAnimationFrame = (n) => frames.delete(n);
  globalThis.setTimeout = (fn) => (timers.set(++id, fn), id);
  globalThis.clearTimeout = (n) => timers.delete(n);
  globalThis.window = { ...target(listeners), innerWidth: 1000, innerHeight: 800, devicePixelRatio: 1 };
  globalThis.document = { ...target(docListeners), visibilityState: 'visible' };
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      this.cb = cb;
      observers.push(this);
    }
    observe() {}
    disconnect() {
      this.cb = () => {};
    }
  };
}

function fakeCanvas() {
  const calls = { fill: 0, arc: 0, clear: 0, style: '' };
  const ctx = {
    setTransform() {},
    clearRect: () => calls.clear++,
    beginPath() {},
    moveTo() {},
    arc: () => calls.arc++,
    fill: () => calls.fill++,
    set fillStyle(v) {
      calls.style = v;
    },
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => (rectReads++, { left: 0, top: 0, width: 1000, height: 800 }),
    parentElement: { getBoundingClientRect: () => ({ width: 1000, height: 800 }) },
  };
  return { canvas, calls };
}

let now = 0;
const runFrame = () => {
  const pending = [...frames.entries()];
  frames.clear();
  now += 1000 / 60;
  pending.forEach(([, fn]) => fn(now));
  return pending.length;
};
const runTimers = () => {
  const pending = [...timers.values()];
  timers.clear();
  pending.forEach((fn) => fn());
  return pending.length;
};
const emit = (map, type, event = {}) => (map[type] ?? []).forEach((fn) => fn(event));

const { createDotGrid } = await import('../src/scripts/dot-grid.ts');

beforeEach(setup);

test('at rest it stops asking for frames and redraws the shimmer from a timer', () => {
  const { canvas, calls } = fakeCanvas();
  const grid = createDotGrid(canvas, { isLight: () => false });
  // No pointer, no waves: the first frame settles and hands over to a timer.
  assert.equal(runFrame(), 1);
  assert.equal(frames.size, 0, 'no rAF loop while settled');
  assert.equal(timers.size, 1, 'shimmer timer armed');
  const before = calls.clear;
  runTimers();
  assert.equal(runFrame(), 1);
  assert.equal(calls.clear, before + 1, 'shimmer frame drawn');
  grid.destroy();
});

test('every dot is drawn each frame, coloured from the theme', () => {
  const { canvas, calls } = fakeCanvas();
  let light = false;
  const grid = createDotGrid(canvas, { isLight: () => light });
  const dots = (Math.ceil(1000 / 26) + 1) * (Math.ceil(800 / 26) + 1);
  calls.arc = 0;
  runFrame();
  assert.equal(calls.arc, dots);
  assert.match(calls.style, /^rgba\(255, 255, 255, 0\.\d{3}\)$/);
  light = true;
  grid.refreshColor();
  runTimers();
  runFrame();
  assert.match(calls.style, /^rgba\(0, 0, 0, 0\.\d{3}\)$/);
});

test('pointer moves go full rate and read the canvas box once per frame, not per event', () => {
  const { canvas, calls } = fakeCanvas();
  createDotGrid(canvas, { isLight: () => false });
  runFrame();
  rectReads = 0;
  for (let i = 0; i < 10; i++) emit(listeners, 'pointermove', { clientX: 500 + i, clientY: 400 });
  assert.equal(rectReads, 0, 'no layout read in the handler');
  assert.equal(timers.size, 0, 'idle timer cancelled');
  assert.equal(frames.size, 1);
  runFrame();
  assert.equal(rectReads, 1);
  assert.equal(frames.size, 1, 'keeps animating while the springs move');
});

test('offscreen or hidden: no frames and no timers; back on screen it resumes', () => {
  const { canvas } = fakeCanvas();
  const grid = createDotGrid(canvas, { isLight: () => false });
  observers[0].cb([{ isIntersecting: false }]);
  assert.equal(frames.size + timers.size, 0);
  emit(listeners, 'pointermove', { clientX: 10, clientY: 10 });
  assert.equal(frames.size, 0, 'input does not wake it offscreen');
  observers[0].cb([{ isIntersecting: true }]);
  assert.equal(frames.size, 1);
  document.visibilityState = 'hidden';
  emit(docListeners, 'visibilitychange');
  assert.equal(frames.size + timers.size, 0);
  document.visibilityState = 'visible';
  emit(docListeners, 'visibilitychange');
  assert.equal(frames.size, 1);
  grid.destroy();
  assert.equal(frames.size + timers.size, 0);
  emit(listeners, 'pointermove', { clientX: 10, clientY: 10 });
  assert.equal(frames.size, 0, 'listeners released on destroy');
});

test('reduced motion draws one static frame and never loops', () => {
  const { canvas, calls } = fakeCanvas();
  createDotGrid(canvas, { isLight: () => false, reduced: true });
  assert.equal(calls.clear, 1);
  assert.equal(frames.size + timers.size, 0);
  emit(listeners, 'pointerdown', { clientX: 10, clientY: 10 });
  assert.equal(frames.size, 0);
});
