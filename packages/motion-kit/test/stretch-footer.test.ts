import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { gsap } from 'gsap';
import { createStretchFooter } from '../src';

/* The footer's frame loop must not run at rest: only while the phantom is in
   view and the smoothed scroll is still catching up. */

let observers: Array<{ cb: IntersectionObserverCallback }> = [];
const OriginalIO = globalThis.IntersectionObserver;

beforeEach(() => {
  observers = [];
  globalThis.IntersectionObserver = class {
    cb: IntersectionObserverCallback;
    constructor(cb: IntersectionObserverCallback) {
      this.cb = cb;
      observers.push(this);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  document.body.innerHTML =
    '<main></main><div data-mk-phantom></div><footer data-mk="stretch-footer"><p data-mk-footer-title>Contact</p></footer>';
  window.scrollY = 0;
});

afterEach(() => {
  globalThis.IntersectionObserver = OriginalIO;
  document.body.innerHTML = '';
  window.scrollY = 0;
  vi.restoreAllMocks();
});

const setScroll = (y: number) => {
  window.scrollY = y;
  window.dispatchEvent(new Event('scroll'));
};

describe('stretch-footer frame loop', () => {
  test('in view but at rest: no ticker callback; a scroll starts it and it stops once settled', () => {
    const add = vi.spyOn(gsap.ticker, 'add');
    const remove = vi.spyOn(gsap.ticker, 'remove');
    const footer = document.querySelector<HTMLElement>('footer')!;
    const instance = createStretchFooter(footer);
    const io = observers.at(-1)!;

    io.cb([{ isIntersecting: true } as IntersectionObserverEntry], io as unknown as IntersectionObserver);
    expect(add).not.toHaveBeenCalled();

    setScroll(400);
    expect(add).toHaveBeenCalledTimes(1);
    const tick = add.mock.calls[0]![0] as (time: number, delta: number) => void;
    for (let i = 0; i < 400 && !remove.mock.calls.length; i++) tick(i / 60, 1000 / 60);
    expect(remove).toHaveBeenCalledWith(tick);

    // Settled: further frames would write the same values, so the loop is gone.
    const writes = vi.spyOn(footer.style, 'setProperty');
    window.dispatchEvent(new Event('scroll')); // same scrollY: nothing to catch up
    expect(add).toHaveBeenCalledTimes(1);
    expect(writes).not.toHaveBeenCalled();

    instance.destroy();
  });

  test('out of view: scrolling does not start the loop; destroy releases it', () => {
    const add = vi.spyOn(gsap.ticker, 'add');
    const remove = vi.spyOn(gsap.ticker, 'remove');
    const instance = createStretchFooter(document.querySelector<HTMLElement>('footer')!);
    const io = observers.at(-1)!;
    setScroll(300);
    expect(add).not.toHaveBeenCalled();

    io.cb([{ isIntersecting: true } as IntersectionObserverEntry], io as unknown as IntersectionObserver);
    expect(add).toHaveBeenCalledTimes(1);
    instance.destroy();
    expect(remove).toHaveBeenCalled();
    setScroll(600);
    expect(add).toHaveBeenCalledTimes(1);
  });
});
