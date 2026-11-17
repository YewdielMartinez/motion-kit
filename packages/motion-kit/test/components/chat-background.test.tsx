import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { CHAT_BACKGROUND_PRESETS, chatBackgroundOf, createChatBackground, parseColors, resolveChatBackground } from '../../src/components/chat-background/engine';
import { defineElements, type MkChatBackgroundElement } from '../../src/elements';
import { ChatBackground } from '../../src/react';

interface FakeAnimation {
  el: Element;
  frames: unknown;
  playbackRate: number;
  playState: 'running' | 'paused' | 'idle';
  cancel: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
  onfinish: (() => void) | null;
}
let animations: FakeAnimation[] = [];
const original = (Element.prototype as unknown as { animate?: unknown }).animate;

beforeEach(() => {
  animations = [];
  (Element.prototype as unknown as { animate: unknown }).animate = function (this: Element, frames: unknown) {
    const animation: FakeAnimation = {
      el: this,
      frames,
      playbackRate: 1,
      playState: 'running',
      cancel: vi.fn(() => {
        animation.playState = 'idle';
      }),
      pause: vi.fn(() => {
        animation.playState = 'paused';
      }),
      play: vi.fn(() => {
        animation.playState = 'running';
      }),
      onfinish: null,
    };
    animations.push(animation);
    return animation;
  };
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  (Element.prototype as unknown as { animate: unknown }).animate = original;
});

const stage = (root: Element) => root.querySelector<HTMLElement>(':scope > .mk-chat-background__stage')!;
const layers = (root: Element) => [...root.querySelectorAll('.mk-chat-background__layer')];
// Orbits (keyframe arrays); the fades of entering layers are not counted.
const live = () => animations.filter((a) => a.playState !== 'idle' && Array.isArray(a.frames));

describe('chat-background options', () => {
  test('default options are today\'s look: two blobs, grain at .3, no inline colours', () => {
    const root = mount('<div class="mk-chat-background"></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root);
    expect(background.options).toMatchObject({ variant: 'blobs', blobs: 2, size: 800, blur: 1, intensity: 1, speed: 1, grain: true, grainStrength: 0.3, background: '', interactive: false, paused: false, colors: null, preset: null });
    expect(stage(root).dataset.mkVariant).toBe('blobs');
    expect(layers(root)).toHaveLength(2);
    expect(root.style.getPropertyValue('--mk-chat-blob-1')).toBe('');
    expect(root.style.getPropertyValue('--mk-chat-hold')).toBe('');
    expect(root.style.getPropertyValue('--mk-chat-grain')).toBe('');
    expect(root.hasAttribute('data-live')).toBe(false);
    // The orbits are Web Animations with today's periods (10 s and 15 s), at rate 1.
    expect(live().map((a) => a.playbackRate)).toEqual([1, 1]);
    background.destroy();
  });

  test('every option changes live, in place: the stage and the noise are never rebuilt', () => {
    const root = mount('<div class="mk-chat-background"></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root);
    const first = stage(root);
    const noise = root.querySelector('.mk-chat-background__noise')!;
    background.set({ colors: ['#ff0000', 'rgb(0, 0, 255)'] });
    expect([1, 2, 3, 4].map((n) => root.style.getPropertyValue(`--mk-chat-blob-${n}`))).toEqual(['#ff0000', 'rgb(0, 0, 255)', '#ff0000', 'rgb(0, 0, 255)']);
    background.set({ colors: ['#111', '#222', '#333'] });
    expect([1, 2, 3, 4].map((n) => root.style.getPropertyValue(`--mk-chat-blob-${n}`))).toEqual(['#111', '#222', '#333', '#111']);
    background.set({ blobs: 4 });
    expect(layers(root)).toHaveLength(4);
    expect(live()).toHaveLength(4);
    background.set({ size: 1000 });
    background.set({ blur: 0.4 });
    expect(root.style.getPropertyValue('--mk-chat-hold')).toBe('35.70%');
    background.set({ intensity: 1.5 });
    expect(root.style.getPropertyValue('--mk-chat-blob-opacity')).toBe('0.750');
    background.set({ background: '#102030' });
    expect(root.style.getPropertyValue('--mk-chat-background-color')).toBe('#102030');
    background.set({ grain: false, grainStrength: 0.6 });
    expect(noise.hasAttribute('data-off')).toBe(true);
    expect(root.style.getPropertyValue('--mk-chat-grain')).toBe('0.6');
    expect(root.hasAttribute('data-live')).toBe(true);
    expect(stage(root)).toBe(first);
    expect(root.querySelector('.mk-chat-background__noise')).toBe(noise);
    expect(background.options).toMatchObject({ blobs: 4, size: 1000, blur: 0.4, intensity: 1.5, background: '#102030', grain: false, grainStrength: 0.6 });
    // undefined gives an option back to its default.
    background.set({ blur: undefined, colors: undefined, background: undefined, grain: undefined });
    expect(root.style.getPropertyValue('--mk-chat-hold')).toBe('');
    expect(root.style.getPropertyValue('--mk-chat-blob-1')).toBe('');
    expect(root.style.getPropertyValue('--mk-chat-background-color')).toBe('');
    expect(noise.hasAttribute('data-off')).toBe(false);
    background.destroy();
  });

  test('speed is the playback rate, independent of energy, and energy still shortens the pass', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root, { speed: 2 });
    expect(live().map((a) => a.playbackRate)).toEqual([2, 2]);
    background.set({ speed: 0.5 });
    expect(live().map((a) => a.playbackRate)).toEqual([0.5, 0.5]);
    background.setEnergy(1);
    // blob 1: 10 s → 6.5 s at energy 1; blob 2: 15 s → 10.5 s.
    expect(live()[0]!.playbackRate).toBeCloseTo((10 / 6.5) * 0.5);
    expect(live()[1]!.playbackRate).toBeCloseTo((15 / 10.5) * 0.5);
    background.destroy();
  });

  test('paused stops the motion and resumes it; destroy cancels every animation', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root, { paused: true });
    expect(live().every((a) => a.playState === 'paused')).toBe(true);
    background.set({ paused: false });
    expect(live().every((a) => a.playState === 'running')).toBe(true);
    background.set({ paused: true });
    expect(live().every((a) => a.pause.mock.calls.length > 0)).toBe(true);
    background.destroy();
    expect(live()).toHaveLength(0);
    expect(root.querySelector('.mk-chat-background__stage')).toBeNull();
    expect(root.getAttribute('style')).toBeNull();
  });

  test('reduced motion shows a still composition: no animations, every option still works', () => {
    media.reduced = true;
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root, { variant: 'aurora', interactive: true });
    expect(animations).toHaveLength(0);
    expect(layers(root).length).toBe(3);
    expect((layers(root)[0] as HTMLElement).style.getPropertyValue('--mk-chat-top')).not.toBe('');
    background.set({ blobs: 5, colors: ['#123456'] });
    expect(layers(root)).toHaveLength(5);
    expect(root.style.getPropertyValue('--mk-chat-blob-3')).toBe('#123456');
    expect(animations).toHaveLength(0);
    background.destroy();
  });

  test('variants build their own layers; changing variant crossfades to a new stage in place', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root);
    const counts: Record<string, number> = { blobs: 2, aurora: 3, mesh: 4, dots: 2, grid: 2, plain: 1 };
    for (const [variant, count] of Object.entries(counts)) {
      background.set({ variant: variant as 'blobs' });
      const current = [...root.querySelectorAll<HTMLElement>(':scope > .mk-chat-background__stage')].at(-1)!;
      expect(current.dataset.mkVariant).toBe(variant);
      expect(current.querySelectorAll('.mk-chat-background__layer')).toHaveLength(count);
      expect(!!current.querySelector('.mk-chat-background__pattern')).toBe(variant === 'dots' || variant === 'grid');
    }
    expect(background.options.variant).toBe('plain');
    background.set({ variant: 'nope' as 'blobs' });
    expect(background.options.variant).toBe('blobs');
    background.destroy();
    expect(root.querySelector('.mk-chat-background__stage')).toBeNull();
  });

  test('a preset sets several options and anything given explicitly wins', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root, { preset: 'night', speed: 3 });
    expect(background.options).toMatchObject({ preset: 'night', variant: 'aurora', blobs: 3, speed: 3, grainStrength: CHAT_BACKGROUND_PRESETS.night.grainStrength });
    expect(stage(root).dataset.mkVariant).toBe('aurora');
    background.set({ variant: 'dots', preset: 'calm' });
    expect(background.options).toMatchObject({ preset: 'calm', variant: 'dots', blobs: 3, speed: 3 });
    background.set({ preset: undefined });
    expect(background.options).toMatchObject({ preset: null, variant: 'dots', blobs: 2, speed: 3 });
    expect(resolveChatBackground({ preset: 'paper', blobs: 5 })).toMatchObject({ variant: 'dots', blobs: 5 });
    background.destroy();
  });

  test('interactive listens to the pointer of the container, and leaves nothing behind', () => {
    const root = mount('<div><div class="mk-chat-background"></div></div>').querySelector('.mk-chat-background') as HTMLElement;
    const host = root.parentElement as HTMLElement;
    const add = vi.spyOn(host, 'addEventListener');
    const remove = vi.spyOn(host, 'removeEventListener');
    const background = createChatBackground(root);
    expect(add).not.toHaveBeenCalledWith('pointermove', expect.anything(), expect.anything());
    background.set({ interactive: true });
    expect(add).toHaveBeenCalledWith('pointermove', expect.any(Function), { passive: true });
    background.set({ interactive: false });
    expect(remove).toHaveBeenCalledWith('pointermove', expect.any(Function));
    background.set({ interactive: true });
    background.destroy();
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(2);
  });

  test('colours parse from commas (not inside parentheses) or JSON, up to four', () => {
    expect(parseColors('#fff, rgb(1, 2, 3), var(--x, red)')).toEqual(['#fff', 'rgb(1, 2, 3)', 'var(--x, red)']);
    expect(parseColors('["#111","#222"]')).toEqual(['#111', '#222']);
    expect(parseColors(['a', 'b', 'c', 'd', 'e'])).toEqual(['a', 'b', 'c', 'd']);
    expect(parseColors('')).toBeUndefined();
  });

  test('chatBackgroundOf and busy still drive the energy', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root);
    expect(chatBackgroundOf(root)).toBe(background);
    media.reduced = true;
    background.busy(true);
    expect(background.energy).toBe(1.6);
    expect(root.style.getPropertyValue('--mk-chat-scale')).toBe((1.16 * 1.8).toFixed(3));
    background.destroy();
  });
});

describe('<mk-chat-background> attributes', () => {
  test('every attribute reaches the engine and changes it in place', () => {
    defineElements(['mk-chat-background']);
    const host = mount('<mk-chat-background variant="aurora" preset="calm" colors="#111, rgb(1, 2, 3)" blobs="4" size="900" blur="0.5" intensity="1.2" speed="2" grain-strength="0.4" background="#010203" interactive paused energy="0.5" scale="1.5"></mk-chat-background>');
    const element = host.firstElementChild as MkChatBackgroundElement;
    const instance = element.instance!;
    expect(instance.options).toMatchObject({ variant: 'aurora', preset: 'calm', colors: ['#111', 'rgb(1, 2, 3)'], blobs: 4, size: 900, blur: 0.5, intensity: 1.2, speed: 2, grainStrength: 0.4, background: '#010203', interactive: true, paused: true });
    expect(instance.energy).toBe(0.5);
    expect(instance.scale).toBe(1.5);
    element.setAttribute('variant', 'mesh');
    expect(element.instance).toBe(instance);
    expect(instance.options.variant).toBe('mesh');
    element.setAttribute('blobs', '5');
    element.setAttribute('colors', '#abc');
    element.setAttribute('grain', 'false');
    element.removeAttribute('paused');
    element.removeAttribute('interactive');
    expect(instance.options).toMatchObject({ blobs: 5, colors: ['#abc'], grain: false, paused: false, interactive: false });
    element.removeAttribute('blobs');
    expect(instance.options.blobs).toBe(3);
    expect(element.querySelector('.mk-chat-background__stage')).not.toBeNull();
    element.removeAttribute('colors');
    expect(instance.options.colors).toEqual(CHAT_BACKGROUND_PRESETS.calm.colors);
    element.remove();
    expect(element.querySelector('.mk-chat-background__stage')).toBeNull();
  });
});

describe('<ChatBackground> props', () => {
  test('props reach the engine and update it in place', () => {
    const { container, rerender } = render(<ChatBackground variant="dots" colors={['#111', '#222']} blobs={3} speed={2} grain={false} />);
    const root = container.querySelector<HTMLElement>('.mk-chat-background')!;
    const instance = chatBackgroundOf(root)!;
    expect(instance.options).toMatchObject({ variant: 'dots', blobs: 3, speed: 2, grain: false, colors: ['#111', '#222'] });
    const first = stage(root);
    rerender(<ChatBackground variant="dots" colors={['#111', '#222']} blobs={4} speed={1} intensity={1.4} interactive />);
    expect(chatBackgroundOf(root)).toBe(instance);
    expect(instance.options).toMatchObject({ blobs: 4, speed: 1, intensity: 1.4, grain: true, interactive: true });
    expect(stage(root)).toBe(first);
  });

  test('a new colors array with the same content changes nothing; different content updates in place', () => {
    const { container, rerender } = render(<ChatBackground colors={['#111', '#222']} />);
    const root = container.querySelector<HTMLElement>('.mk-chat-background')!;
    const instance = chatBackgroundOf(root)!;
    const set = vi.spyOn(instance, 'set');
    const created = stage(root);
    rerender(<ChatBackground colors={['#111', '#222']} />);
    rerender(<ChatBackground colors={['#111', '#222']} className="x" />);
    expect(set).not.toHaveBeenCalled();
    expect(chatBackgroundOf(root)).toBe(instance);
    act(() => rerender(<ChatBackground colors={['#333', '#444']} />));
    expect(set).toHaveBeenCalledTimes(1);
    expect(root.style.getPropertyValue('--mk-chat-blob-1')).toBe('#333');
    expect(chatBackgroundOf(root)).toBe(instance);
    expect(stage(root)).toBe(created);
  });

  test('energy and scale still follow the props, and unmounting releases everything', () => {
    const { container, rerender, unmount } = render(<ChatBackground energy={0.5} />);
    const root = container.querySelector<HTMLElement>('.mk-chat-background')!;
    expect(root.style.getPropertyValue('--mk-chat-orbit-1')).toBe('8.250s');
    rerender(<ChatBackground energy={1} scale={2} />);
    expect(root.style.getPropertyValue('--mk-chat-scale')).toBe('2.200');
    unmount();
    expect(live()).toHaveLength(0);
  });
});

describe('chat-background stylesheet', () => {
  const css = readFileSync(resolve(__dirname, '../../src/components/chat-background/chat-background.css'), 'utf8');
  test('documented variables are read at the point of use with today\'s values as fallback', () => {
    expect(css).toContain('var(--mk-chat-blob-1, var(--md-sys-color-primary-container))');
    expect(css).toContain('var(--mk-chat-blob-2, var(--md-sys-color-tertiary-container))');
    expect(css).toContain('var(--mk-chat-blob-3, var(--mk-chat-c1))');
    expect(css).toContain('var(--mk-chat-blob-4, var(--mk-chat-c2))');
    for (const fragment of [
      'var(--mk-chat-background-color, transparent)',
      'var(--mk-chat-saturate, 150%)',
      'var(--mk-chat-blob-diameter, 800px)',
      'var(--mk-chat-grain, 0.3)',
      'var(--mk-chat-fade, 1s)',
      'var(--mk-chat-change, 0.7s)',
      'var(--mk-chat-lean, 28px)',
      'var(--mk-chat-pattern-gap, 22px)',
    ]) {
      expect(css, fragment).toContain(fragment);
    }
    expect(css).toContain('radial-gradient(circle at center, var(--mk-chat-c) 0%, var(--mk-chat-c) var(--mk-chat-hold), transparent 70%)');
  });
  test('nothing animates a blur or a filter', () => {
    expect(css).not.toMatch(/blur\(/);
    expect(css).not.toMatch(/transition:[^;]*filter/);
    expect(css).not.toMatch(/@keyframes/);
  });
});
