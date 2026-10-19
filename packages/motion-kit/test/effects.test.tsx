import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { mount } from './helpers';
import { media } from './setup';
import { ANIMATIONS, animate, confetti, leave } from '../src';
import { Frost } from '../src/react';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const animationEnd = (name: string) => {
  const event = new Event('animationend', { bubbles: true });
  Object.defineProperty(event, 'animationName', { value: name });
  return event;
};

describe('animate', () => {
  test('adds the class, waits for its own animationend and takes the class off', async () => {
    const el = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    let done = false;
    const playing = animate(el, 'shake').then(() => (done = true));
    expect(el.classList.contains('mk-anim-shake')).toBe(true);
    el.dispatchEvent(animationEnd('mk-other'));
    await flush();
    expect(done).toBe(false);
    el.dispatchEvent(animationEnd('mk-shake'));
    await playing;
    expect(el.classList.contains('mk-anim-shake')).toBe(false);
  });

  test('a repeat restarts it (class off, reflow, class on)', () => {
    const el = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    void animate(el, 'highlight');
    const remove = vi.spyOn(el.classList, 'remove');
    const add = vi.spyOn(el.classList, 'add');
    void animate(el, 'highlight');
    expect(remove).toHaveBeenCalledWith('mk-anim-highlight');
    expect(add).toHaveBeenCalledWith('mk-anim-highlight');
    expect(remove.mock.invocationCallOrder[0]!).toBeLessThan(add.mock.invocationCallOrder[0]!);
  });

  test('exits keep their end state; collapse measures its height first', async () => {
    const el = mount('<li>Fila</li>').firstElementChild as HTMLElement;
    const out = animate(el, 'out');
    el.dispatchEvent(animationEnd('mk-out'));
    await out;
    expect(el.classList.contains('mk-anim-out')).toBe(true);
    void animate(el, 'collapse');
    expect(el.style.getPropertyValue('--mk-collapse-from')).toBe('0px');
  });

  test('resolves on its own after the duration, and on abort', async () => {
    vi.useFakeTimers();
    const el = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    let done = false;
    void animate(el, 'fade').then(() => (done = true));
    await vi.advanceTimersByTimeAsync(399);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toBe(true);
    const controller = new AbortController();
    const aborted = animate(el, 'wipe', { signal: controller.signal });
    controller.abort();
    await aborted;
    expect(el.classList.contains('mk-anim-wipe')).toBe(false);
  });

  test('reduced motion resolves at once; unknown names warn', async () => {
    media.reduced = true;
    const el = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    await animate(el, 'shake');
    expect(el.className).toBe('');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await animate(el, 'nope' as never);
    expect(warn).toHaveBeenCalled();
    expect(ANIMATIONS).toContain('shake-strong');
  });
});

describe('leave', () => {
  test('animates out, then removes the element and frees the focus', async () => {
    const host = mount('<ul><li><button>Borrar</button></li></ul>');
    const row = host.querySelector('li')!;
    row.querySelector('button')!.focus();
    const leaving = leave(row, 'out-left');
    row.dispatchEvent(animationEnd('mk-out-left'));
    await leaving;
    expect(row.isConnected).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  test('remove: false hides it instead; reduced motion is instant', async () => {
    media.reduced = true;
    const host = mount('<ul><li>Una</li><li>Dos</li></ul>');
    const [first, second] = [...host.querySelectorAll('li')];
    await leave(first!, 'collapse', { remove: false });
    expect(first!.hidden).toBe(true);
    expect(first!.className).toBe('');
    await leave(second!, 'out');
    expect(second!.isConnected).toBe(false);
  });
});

describe('confetti', () => {
  test('without a 2D canvas it draws nothing and finishes at once', async () => {
    const shot = confetti(document.body);
    await shot.finished;
    expect(document.querySelector('canvas')).toBeNull();
    expect(() => shot.stop()).not.toThrow();
  });

  test('with a canvas it draws until every piece fades, then removes itself', async () => {
    const calls: string[] = [];
    const context = new Proxy({} as Record<string, unknown>, {
      get: (_target, name) => (name === 'canvas' ? null : (..._args: unknown[]) => calls.push(String(name))),
      set: () => true,
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const origin = mount('<button>Enviar</button>').firstElementChild!;
    const shot = confetti(origin, { colors: ['#000'] });
    const canvas = document.querySelector('canvas')!;
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(canvas.style.pointerEvents).toBe('none');
    let now = performance.now();
    for (let i = 0; i < 200 && frames.length; i++) frames.shift()!((now += 1000 / 60));
    await shot.finished;
    expect(calls).toContain('fillRect');
    expect(canvas.isConnected).toBe(false);
  });

  test('reduced motion: no particles', async () => {
    media.reduced = true;
    await confetti().finished;
    expect(document.querySelector('canvas')).toBeNull();
  });
});

describe('<Frost />', () => {
  test('renders five layers with its options as variables', () => {
    const { container } = render(<Frost position="top" fixed height={80} strength={2} />);
    const frost = container.firstElementChild as HTMLElement;
    expect(frost.className).toBe('mk-frost mk-frost--top mk-frost--fixed');
    expect(frost.getAttribute('aria-hidden')).toBe('true');
    expect(frost.querySelectorAll('i')).toHaveLength(5);
    expect(frost.style.getPropertyValue('--mk-frost-height')).toBe('80px');
    expect(frost.style.getPropertyValue('--mk-frost-strength')).toBe('2');
  });
});
