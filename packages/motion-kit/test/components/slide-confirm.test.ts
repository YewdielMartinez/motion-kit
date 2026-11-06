import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSlideConfirm, type SlideConfirmState } from '../../src/components/slide-confirm/engine';

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (html = '<div class="mk-slide-confirm"></div>') => mount(html).firstElementChild as HTMLElement;
const thumbOf = (root: HTMLElement) => root.querySelector('[data-mk-part="thumb"]') as HTMLElement;
const textOf = (root: HTMLElement) => root.querySelector('[data-mk-part="text"]') as HTMLElement;
const state = (root: HTMLElement) => root.getAttribute('data-mk-state');
const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

/** jsdom has no layout: the track is 1 px wide, so clientX deltas are progress. */
function pointer(target: Element, type: string, clientX: number, pointerId = 1) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: pointerId });
  target.dispatchEvent(event);
}
const drag = (root: HTMLElement, to: number) => {
  const thumb = thumbOf(root);
  pointer(thumb, 'pointerdown', 0);
  pointer(thumb, 'pointermove', to);
  pointer(thumb, 'pointerup', to);
};
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('slide-confirm', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-slide-confirm"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createSlideConfirm(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('destroy() restores authored content', () => {
    const root = setup('<div class="mk-slide-confirm">Desliza ya</div>');
    const instance = createSlideConfirm(root);
    expect(textOf(root).textContent).toBe('Desliza ya');
    instance.destroy();
    expect(root.textContent).toBe('Desliza ya');
    expect(root.querySelector('[data-mk-part]')).toBeNull();
  });

  test('renders an idle slider with a default label and a hint', () => {
    const root = setup();
    const confirm = createSlideConfirm(root);
    const thumb = thumbOf(root);
    expect(confirm.state).toBe('idle');
    expect(state(root)).toBe('idle');
    expect(textOf(root).textContent).toBe('Desliza para pagar');
    expect(thumb.getAttribute('role')).toBe('slider');
    expect(thumb.getAttribute('tabindex')).toBe('0');
    expect(thumb.getAttribute('aria-valuenow')).toBe('0');
    expect(thumb.getAttribute('aria-label')).toBe('Desliza para pagar');
    const hint = root.querySelector('[data-mk-part="hint"]') as HTMLElement;
    expect(thumb.getAttribute('aria-describedby')).toBe(hint.id);
  });

  test('custom labels, colours and height are applied', () => {
    const root = setup();
    createSlideConfirm(root, { label: 'Swipe', hint: 'Ayuda', height: 52, thumbColor: '#fff' });
    expect(textOf(root).textContent).toBe('Swipe');
    expect(root.querySelector('[data-mk-part="hint"]')?.textContent).toBe('Ayuda');
    expect(root.style.getPropertyValue('--mk-slide-height')).toBe('52px');
    expect(root.style.getPropertyValue('--mk-slide-thumb')).toBe('#fff');
  });

  test('releasing before the threshold springs back to idle without confirming', () => {
    media.reduced = true;
    const root = setup();
    const onConfirm = vi.fn();
    const slide = createSlideConfirm(root, { onConfirm });
    drag(root, 0.5);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(slide.state).toBe('idle');
    expect(root.style.getPropertyValue('--mk-slide-p')).toBe('0.0000');
  });

  test('dragging shows the dragging state and arms past the threshold', () => {
    media.reduced = true;
    const root = setup();
    const slide = createSlideConfirm(root, { threshold: 0.8 });
    const thumb = thumbOf(root);
    pointer(thumb, 'pointerdown', 0);
    expect(slide.state).toBe('dragging');
    pointer(thumb, 'pointermove', 0.5);
    expect(root.hasAttribute('data-mk-armed')).toBe(false);
    expect(thumb.getAttribute('aria-valuenow')).toBe('50');
    pointer(thumb, 'pointermove', 0.85);
    expect(root.hasAttribute('data-mk-armed')).toBe(true);
    pointer(thumb, 'pointercancel', 0.85);
    expect(slide.state).toBe('idle');
    expect(root.hasAttribute('data-mk-armed')).toBe(false);
  });

  test('releasing past the threshold confirms; without a promise it succeeds at once', () => {
    media.reduced = true;
    const root = setup();
    const states: SlideConfirmState[] = [];
    const onConfirm = vi.fn();
    const events: string[] = [];
    for (const name of ['mk:confirm', 'mk:success']) root.addEventListener(name, () => events.push(name));
    const slide = createSlideConfirm(root, { onConfirm, onStateChange: (s) => states.push(s) });
    drag(root, 0.95);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(slide.state).toBe('success');
    expect(textOf(root).textContent).toBe('Pagado');
    expect(events).toEqual(['mk:confirm', 'mk:success']);
    expect(states).toEqual(['dragging', 'success']);
    expect(root.style.getPropertyValue('--mk-slide-p')).toBe('1.0000');
  });

  test('a threshold below the drag lets a smaller drag confirm', () => {
    media.reduced = true;
    const root = setup();
    const slide = createSlideConfirm(root, { threshold: 0.5 });
    drag(root, 0.6);
    expect(slide.state).toBe('success');
  });

  test('a pending promise shows loading, then success when it resolves', async () => {
    media.reduced = true;
    const root = setup();
    let resolve!: () => void;
    const slide = createSlideConfirm(root, { onConfirm: () => new Promise<void>((r) => (resolve = r)) });
    slide.confirm();
    expect(slide.state).toBe('loading');
    expect(textOf(root).textContent).toBe('Procesando…');
    expect(thumbOf(root).getAttribute('aria-readonly')).toBe('true');
    resolve();
    await flush();
    expect(slide.state).toBe('success');
    expect(textOf(root).textContent).toBe('Pagado');
  });

  test('a rejected promise shows the error with its reason, then resets', async () => {
    media.reduced = true;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const root = setup();
    const reasons: unknown[] = [];
    const resets: number[] = [];
    root.addEventListener('mk:error', (e) => reasons.push((e as CustomEvent).detail.reason));
    root.addEventListener('mk:reset', () => resets.push(1));
    const failure = new Error('declinada');
    const slide = createSlideConfirm(root, { errorDuration: 500, onConfirm: () => Promise.reject(failure) });
    slide.confirm();
    await flush();
    expect(slide.state).toBe('error');
    expect(textOf(root).textContent).toBe('Pago rechazado');
    expect(reasons).toEqual([failure]);
    vi.advanceTimersByTime(600);
    expect(slide.state).toBe('idle');
    expect(textOf(root).textContent).toBe('Desliza para pagar');
    expect(resets).toHaveLength(1);
    expect(root.style.getPropertyValue('--mk-slide-p')).toBe('0.0000');
  });

  test('a synchronous throw in onConfirm is an error', () => {
    media.reduced = true;
    const root = setup();
    const slide = createSlideConfirm(root, {
      onConfirm: () => {
        throw new Error('boom');
      },
    });
    slide.confirm();
    expect(slide.state).toBe('error');
  });

  test('waitUntil on mk:confirm keeps it loading until it settles', async () => {
    media.reduced = true;
    const root = setup();
    let resolve!: () => void;
    root.addEventListener('mk:confirm', (e) => (e as CustomEvent).detail.waitUntil(new Promise<void>((r) => (resolve = r))));
    const slide = createSlideConfirm(root);
    slide.confirm();
    expect(slide.state).toBe('loading');
    resolve();
    await flush();
    expect(slide.state).toBe('success');
  });

  test('resetAfter returns to idle after success', () => {
    media.reduced = true;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const root = setup();
    const slide = createSlideConfirm(root, { resetAfter: 1000 });
    slide.confirm();
    expect(slide.state).toBe('success');
    vi.advanceTimersByTime(1100);
    expect(slide.state).toBe('idle');
  });

  test('reset() goes back to idle and confirms again afterwards; confirm() while success is ignored', () => {
    media.reduced = true;
    const root = setup();
    const onConfirm = vi.fn();
    const slide = createSlideConfirm(root, { onConfirm });
    slide.confirm();
    slide.confirm();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    slide.reset();
    expect(slide.state).toBe('idle');
    slide.confirm();
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  test('reset() while loading ignores the late outcome', async () => {
    media.reduced = true;
    const root = setup();
    let resolve!: () => void;
    const slide = createSlideConfirm(root, { onConfirm: () => new Promise<void>((r) => (resolve = r)) });
    slide.confirm();
    slide.reset();
    resolve();
    await flush();
    expect(slide.state).toBe('idle');
  });

  test('the optional hidden input submits "confirmed" only after success', () => {
    media.reduced = true;
    const root = setup('<form><div class="mk-slide-confirm"></div></form>');
    const target = root.querySelector('.mk-slide-confirm') as HTMLElement;
    const slide = createSlideConfirm(target, { name: 'paid' });
    const hidden = target.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.name).toBe('paid');
    expect(hidden.value).toBe('');
    slide.confirm();
    expect(hidden.value).toBe('confirmed');
    slide.reset();
    expect(hidden.value).toBe('');
  });

  test('keyboard: arrows step the thumb, End and Enter confirm, Home goes back', () => {
    media.reduced = true;
    const root = setup();
    const slide = createSlideConfirm(root);
    const thumb = thumbOf(root);
    key(thumb, 'ArrowRight');
    expect(thumb.getAttribute('aria-valuenow')).toBe('25');
    key(thumb, 'ArrowRight');
    expect(thumb.getAttribute('aria-valuenow')).toBe('50');
    key(thumb, 'ArrowLeft');
    expect(thumb.getAttribute('aria-valuenow')).toBe('25');
    key(thumb, 'Home');
    expect(thumb.getAttribute('aria-valuenow')).toBe('0');
    key(thumb, 'Enter');
    expect(slide.state).toBe('success');
    expect(thumb.getAttribute('aria-valuenow')).toBe('100');
    slide.reset();
    key(thumb, 'End');
    expect(slide.state).toBe('success');
    slide.reset();
    key(thumb, ' ');
    expect(slide.state).toBe('success');
  });

  test('keyboard: stepping to the end confirms', () => {
    media.reduced = true;
    const root = setup();
    const slide = createSlideConfirm(root);
    const thumb = thumbOf(root);
    key(thumb, 'PageUp');
    key(thumb, 'PageUp');
    expect(slide.state).toBe('success');
  });

  test('disabled: no tabindex stop, aria-disabled, and nothing confirms', () => {
    media.reduced = true;
    const root = setup();
    const onConfirm = vi.fn();
    const slide = createSlideConfirm(root, { disabled: true, onConfirm });
    const thumb = thumbOf(root);
    expect(thumb.getAttribute('tabindex')).toBe('-1');
    expect(thumb.getAttribute('aria-disabled')).toBe('true');
    expect(root.hasAttribute('data-mk-disabled')).toBe(true);
    slide.confirm();
    key(thumb, 'Enter');
    drag(root, 1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(slide.state).toBe('idle');
  });

  test('burst false does not break success', () => {
    const root = setup();
    const slide = createSlideConfirm(root, { burst: false });
    slide.confirm();
    expect(slide.state).toBe('success');
  });

  test('destroy during loading cancels the outcome and timers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const root = setup();
    let resolve!: () => void;
    const onStateChange = vi.fn();
    const slide = createSlideConfirm(root, { onConfirm: () => new Promise<void>((r) => (resolve = r)), onStateChange });
    slide.confirm();
    const calls = onStateChange.mock.calls.length;
    slide.destroy();
    resolve();
    await flush();
    vi.advanceTimersByTime(5000);
    expect(onStateChange.mock.calls.length).toBe(calls);
    expect(root.querySelector('[data-mk-part]')).toBeNull();
  });

  test('a null root returns an inert instance', () => {
    const slide = createSlideConfirm(null);
    expect(slide.state).toBe('idle');
    expect(() => {
      slide.confirm();
      slide.reset();
      slide.destroy();
    }).not.toThrow();
  });
});
