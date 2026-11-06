import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { gsap } from 'gsap';
import { mount } from '../helpers';
import { media } from '../setup';
import { createVoiceAura } from '../../src/components/voice-aura/engine';
import { defineVoiceAura, type MkVoiceAuraElement } from '../../src/components/voice-aura/element';

/* The shared ticker, driven by hand at 60 Hz (dt = 1), so easing is exact. */
const ticks = new Set<(dt: number) => void>();
vi.mock('../../src/core/loop', () => ({
  subscribe: (fn: (dt: number) => void) => {
    ticks.add(fn);
    return () => ticks.delete(fn);
  },
}));

/*
 * jsdom has no Web Audio: a tiny stand-in records the graph, and its analyser
 * returns a steady sine of a chosen amplitude.
 */
const graph = { contexts: [] as FakeContext[], amplitude: 0.2 };

class FakeNode {
  connections: unknown[] = [];
  connect(node: unknown) {
    this.connections.push(node);
    return node;
  }
  disconnect() {
    this.connections = [];
  }
}

class FakeAnalyser extends FakeNode {
  fftSize = 2048;
  getFloatTimeDomainData(buffer: Float32Array) {
    for (let i = 0; i < buffer.length; i++) buffer[i] = graph.amplitude * Math.sin(i / 3);
  }
  getByteTimeDomainData() {}
}

class FakeContext {
  state = 'running';
  closed = false;
  destination = new FakeNode();
  sampleRate = 48000;
  constructor() {
    graph.contexts.push(this);
  }
  createAnalyser() {
    return new FakeAnalyser();
  }
  createMediaStreamSource() {
    return new FakeNode();
  }
  createMediaElementSource() {
    return new FakeNode();
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    this.closed = true;
    return Promise.resolve();
  }
}

const fakeStream = () => {
  const tracks = [{ stop: vi.fn() }];
  return { stream: { getTracks: () => tracks } as unknown as MediaStream, tracks };
};

const host = (html = '<div class="mk-voice-aura"></div>') => mount(`<div style="position: relative">${html}</div>`).firstElementChild!.firstElementChild as HTMLElement;
const level = (root: HTMLElement) => Number(root.style.getPropertyValue('--mk-voice-aura-level'));
const frames = (n: number) => {
  for (let i = 0; i < n; i++) [...ticks].forEach((fn) => fn(1));
};
const finishTweens = () => gsap.globalTimeline.getChildren().forEach((tween) => tween.progress(1));

let visibility: PropertyDescriptor | undefined;

beforeEach(() => {
  // The loop sleeps on a hidden page: these tests play on a visible one.
  visibility = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
});

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  delete (document as unknown as Record<string, unknown>).visibilityState;
  if (visibility) Object.defineProperty(Document.prototype, 'visibilityState', visibility);
  delete (globalThis as Record<string, unknown>).AudioContext;
  graph.contexts.length = 0;
  vi.restoreAllMocks();
});

describe('voice-aura', () => {
  for (const reduced of [false, true]) {
    test(`a decorative field of blobs; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, async () => {
      media.reduced = reduced;
      (globalThis as Record<string, unknown>).AudioContext = FakeContext;
      const root = host('<div class="mk-voice-aura" style="color: red"></div>');
      const before = root.outerHTML;
      const aura = createVoiceAura(root, { state: 'speaking', height: 240, colors: ['red', 'blue'], level: 0.5 });
      expect(root.getAttribute('aria-hidden')).toBe('true');
      expect(root.dataset.mkState).toBe('speaking');
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      expect(root.querySelectorAll('[data-mk-aura-blob]')).toHaveLength(5);
      expect(root.querySelector('[data-mk-aura-floor]')).not.toBeNull();
      expect(root.style.getPropertyValue('--mk-voice-aura-height')).toBe('240px');
      await aura.connect(fakeStream().stream);
      frames(3);
      aura.hide();
      aura.destroy();
      aura.destroy();
      expect(root.outerHTML).toBe(before);
      expect(graph.contexts[0]!.closed).toBe(true);
    });
  }

  test('states: valid ones are kept, announced as mk:state and written on the root', () => {
    const root = host();
    const seen: Array<{ state: string; previous: string }> = [];
    root.addEventListener('mk:state', (event) => seen.push((event as CustomEvent).detail));
    const aura = createVoiceAura(root);
    expect(aura.state).toBe('idle');
    aura.setState('listening');
    aura.setState('listening');
    aura.setState('thinking');
    aura.setState('shouting' as never);
    expect(aura.state).toBe('thinking');
    expect(root.dataset.mkState).toBe('thinking');
    expect(seen).toEqual([
      { state: 'listening', previous: 'idle' },
      { state: 'thinking', previous: 'listening' },
    ]);
    aura.destroy();
  });

  test('setLevel changes the target at once; the drawing rises fast and falls slower', () => {
    const root = host();
    const aura = createVoiceAura(root);
    frames(1);
    expect(level(root)).toBe(0);
    aura.setLevel(1);
    expect(aura.level).toBe(1);
    frames(2);
    const rising = level(root);
    expect(rising).toBeGreaterThan(0.3);
    expect(rising).toBeLessThan(1);
    frames(40);
    expect(level(root)).toBeCloseTo(1, 2);
    aura.setLevel(0);
    expect(aura.level).toBe(0);
    frames(2);
    // Release is slower than attack: after the same frames it has fallen less than it rose.
    expect(1 - level(root)).toBeLessThan(rising);
    aura.setLevel(7);
    expect(aura.level).toBe(1);
    aura.setLevel(Number.NaN);
    expect(aura.level).toBe(0);
    aura.destroy();
  });

  test('reduced motion: no entrance and the height follows the level directly', () => {
    media.reduced = true;
    const root = host();
    const aura = createVoiceAura(root, { intensity: 0.5 });
    const field = root.querySelector<HTMLElement>('[data-mk-aura-field]')!;
    expect(field.style.transform).toContain('translate3d(0, 0.000%, 0)');
    expect(field.style.filter).toBe('');
    const low = field.style.transform;
    aura.setLevel(0.8);
    expect(level(root)).toBeCloseTo(0.8, 3);
    expect(field.style.transform).not.toBe(low);
    aura.hide();
    expect(aura.visible).toBe(false);
    expect(Number(field.style.opacity)).toBe(0);
    aura.show();
    expect(Number(field.style.opacity)).toBeGreaterThan(0);
    expect(Number(field.style.opacity)).toBeLessThanOrEqual(0.5);
    aura.destroy();
  });

  test('options: clamped, live, and colours per state or for all', () => {
    const root = host();
    const aura = createVoiceAura(root, { speed: 9, expressiveness: -1, height: '40%', colors: { listening: ['#f00'], speaking: ['#0f0', '#00f'] } });
    expect(root.style.getPropertyValue('--mk-voice-aura-height')).toBe('40%');
    expect(root.style.getPropertyValue('--mk-voice-aura-listening-1')).toBe('#f00');
    expect(root.style.getPropertyValue('--mk-voice-aura-listening-3')).toBe('#f00');
    expect(root.style.getPropertyValue('--mk-voice-aura-speaking-3')).toBe('#0f0');
    expect(root.style.getPropertyValue('--mk-voice-aura-idle-1')).toBe('');
    aura.set({ colors: ['tomato'], height: '120' });
    expect(root.style.getPropertyValue('--mk-voice-aura-idle-2')).toBe('tomato');
    expect(root.style.getPropertyValue('--mk-voice-aura-thinking-1')).toBe('tomato');
    expect(root.style.getPropertyValue('--mk-voice-aura-height')).toBe('120px');
    aura.set({ colors: null, height: null, state: 'speaking', level: 0.4 });
    expect(root.style.getPropertyValue('--mk-voice-aura-idle-2')).toBe('');
    expect(root.style.getPropertyValue('--mk-voice-aura-height')).toBe('');
    expect(aura.state).toBe('speaking');
    expect(aura.level).toBe(0.4);
    aura.destroy();
    expect(root.hasAttribute('style')).toBe(false);
  });

  test('show rises the field; once hidden the loop sleeps and a change is drawn at once', () => {
    const root = host();
    const aura = createVoiceAura(root);
    const field = root.querySelector<HTMLElement>('[data-mk-aura-field]')!;
    expect(Number(field.style.opacity)).toBe(0);
    expect(field.style.transform).toContain('translate3d(0, 38.000%, 0)');
    expect(ticks.size).toBe(1);
    finishTweens();
    frames(1);
    expect(Number(field.style.opacity)).toBeGreaterThan(0);
    expect(field.style.filter).toBe('');
    aura.hide();
    finishTweens();
    expect(Number(field.style.opacity)).toBe(0);
    expect(ticks.size).toBe(0);
    aura.setLevel(0.7);
    expect(level(root)).toBeCloseTo(0.7, 3);
    aura.show();
    expect(ticks.size).toBe(1);
    aura.destroy();
    expect(ticks.size).toBe(0);
  });

  test('a connected stream drives the level; disconnect closes the context and keeps the tracks', async () => {
    (globalThis as Record<string, unknown>).AudioContext = FakeContext;
    const root = host();
    const events: unknown[] = [];
    root.addEventListener('mk:audio', (event) => events.push((event as CustomEvent).detail));
    const aura = createVoiceAura(root);
    const { stream, tracks } = fakeStream();
    graph.amplitude = 0.3;
    await aura.connect(stream);
    expect(aura.connected).toBe(true);
    frames(30);
    expect(aura.level).toBeGreaterThan(0.5);
    aura.setLevel(0);
    frames(1);
    expect(aura.level).toBeGreaterThan(0.5);
    aura.disconnect();
    expect(aura.connected).toBe(false);
    expect(aura.level).toBe(0);
    expect(graph.contexts[0]!.closed).toBe(true);
    expect(tracks[0]!.stop).not.toHaveBeenCalled();
    expect(events).toEqual([
      { connected: true, kind: 'stream' },
      { connected: false, kind: null },
    ]);
    // Asked to: its tracks stop with it.
    const owned = fakeStream();
    await aura.connect(owned.stream, { stopTracks: true });
    aura.destroy();
    expect(owned.tracks[0]!.stop).toHaveBeenCalled();
  });

  test('connectMicrophone owns the tracks it asked for; a refusal is an mk:error and a rejection', async () => {
    (globalThis as Record<string, unknown>).AudioContext = FakeContext;
    const owned = fakeStream();
    const getUserMedia = vi.fn().mockResolvedValueOnce(owned.stream).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    const root = host();
    const errors: unknown[] = [];
    root.addEventListener('mk:error', (event) => errors.push(event));
    const aura = createVoiceAura(root);
    await expect(aura.connectMicrophone()).resolves.toBe(owned.stream);
    expect(aura.connected).toBe(true);
    aura.disconnect();
    expect(owned.tracks[0]!.stop).toHaveBeenCalled();
    await expect(aura.connectMicrophone()).rejects.toThrow('denied');
    expect(errors).toHaveLength(1);
    expect(aura.connected).toBe(false);
    aura.destroy();
    delete (navigator as unknown as Record<string, unknown>).mediaDevices;
  });

  test('without Web Audio, connecting is a no-op that leaves the aura working', async () => {
    const root = host();
    const aura = createVoiceAura(root);
    const { stream, tracks } = fakeStream();
    await aura.connect(stream);
    await aura.connectElement(document.createElement('audio'));
    expect(aura.connected).toBe(false);
    expect(tracks[0]!.stop).not.toHaveBeenCalled();
    aura.setLevel(0.5);
    expect(aura.level).toBe(0.5);
    aura.destroy();
  });

  test('a missing root is inert', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const aura = createVoiceAura(null);
    aura.setLevel(1);
    aura.destroy();
    expect(aura.state).toBe('idle');
    warn.mockRestore();
  });

  test('the element changes the running aura in place', () => {
    defineVoiceAura();
    const parent = mount('<div style="position: relative"><mk-voice-aura class="mk-voice-aura" state="listening" speed="2"></mk-voice-aura></div>');
    const el = parent.querySelector('mk-voice-aura') as MkVoiceAuraElement;
    const instance = el.instance;
    expect(el.state).toBe('listening');
    el.setLevel(0.6);
    el.setAttribute('state', 'speaking');
    el.setAttribute('speed', '0.5');
    el.setAttribute('height', '50%');
    el.setAttribute('colors', '["gold"]');
    expect(el.instance).toBe(instance);
    expect(el.state).toBe('speaking');
    expect(el.level).toBe(0.6);
    expect(el.style.getPropertyValue('--mk-voice-aura-height')).toBe('50%');
    expect(el.style.getPropertyValue('--mk-voice-aura-speaking-1')).toBe('gold');
    el.hide();
    expect(el.instance!.visible).toBe(false);
    el.show();
    expect(el.instance!.visible).toBe(true);
    el.remove();
    expect(el.instance).toBeNull();
    expect(el.querySelector('[data-mk-aura-field]')).toBeNull();
  });
});
