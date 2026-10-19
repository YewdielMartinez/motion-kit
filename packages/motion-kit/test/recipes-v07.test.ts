import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from './helpers';
import { media } from './setup';
import { TIMING, createCardDock, createFillText, createSnapStrip, gsap } from '../src';

/** A controllable IntersectionObserver (the setup one never fires). */
class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  constructor(public callback: IntersectionObserverCallback) {
    FakeObserver.all.push(this);
  }
  observe(target: Element) {
    this.targets.push(target);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
  fire(isIntersecting: boolean) {
    const entries = this.targets.map((target) => ({ target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }));
    this.callback(entries as unknown as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

beforeEach(() => {
  FakeObserver.all = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  media.reduced = false;
});

/** matchMedia that also answers the tablet-touch query. */
const tabletTouch = (on: boolean) => {
  const original = window.matchMedia;
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    if (query.includes('hover: none')) return { ...original(query), matches: on };
    return original(query);
  });
};

describe('card-dock', () => {
  const markup = `<div class="mk-card-dock" aria-label="Productos">
      <div class="mk-card-dock__item"><a class="mk-card-dock__card" href="#a">A</a><span class="mk-card-dock__title">Uno</span></div>
      <div class="mk-card-dock__item"><a class="mk-card-dock__card" href="#b">B</a><span class="mk-card-dock__title">Dos</span></div>
      <div class="mk-card-dock__item"><a class="mk-card-dock__card" href="#c">C</a><span class="mk-card-dock__title">Tres</span></div>
      <span class="mk-card-dock__cta">Shop now</span>
    </div>`;

  test('spreads the cards for 1.6 s (iyo), then stacks them and shows the call to action', () => {
    vi.useFakeTimers();
    const root = mount(markup).firstElementChild as HTMLElement;
    const dock = createCardDock(root);
    expect(TIMING.cardDock.intro).toBe(1600);
    expect(root.hasAttribute('data-mk-spread')).toBe(true);
    expect(root.hasAttribute('data-mk-settled')).toBe(false);
    vi.advanceTimersByTime(1600);
    expect(root.hasAttribute('data-mk-spread')).toBe(false);
    expect(root.hasAttribute('data-mk-settled')).toBe(true);
    dock.expand();
    expect(dock.expanded).toBe(true);
    expect(root.hasAttribute('data-mk-expanded')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(root.hasAttribute('data-mk-expanded')).toBe(false);
    dock.expand();
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dock.expanded).toBe(false);
    dock.destroy();
    expect(root.outerHTML).toBe(mount(markup).firstElementChild!.outerHTML);
  });

  test('tablet without hover: the first tap opens the stack instead of following the link', () => {
    tabletTouch(true);
    const root = mount(markup).firstElementChild as HTMLElement;
    const dock = createCardDock(root, { intro: 0 });
    const link = root.querySelector('a')!;
    const first = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(first);
    expect(first.defaultPrevented).toBe(true);
    expect(dock.expanded).toBe(true);
    const second = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(second);
    expect(second.defaultPrevented).toBe(false);
    dock.destroy();
  });

  test('a desktop click follows the link; reduced motion skips the spread', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const dock = createCardDock(root);
    expect(root.hasAttribute('data-mk-spread')).toBe(false);
    expect(root.hasAttribute('data-mk-settled')).toBe(true);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    root.querySelector('a')!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    dock.destroy();
  });
});

describe('snap-strip', () => {
  const strip = () => {
    const root = mount(`<div class="mk-snap-strip"><article>Uno</article><article>Dos</article><article>Tres</article></div>`)
      .firstElementChild as HTMLElement;
    const items = [...root.children] as HTMLElement[];
    root.getBoundingClientRect = () => new DOMRect(0, 0, 300, 200);
    items.forEach((item, i) => (item.getBoundingClientRect = () => new DOMRect(i * 250 - root.scrollLeft, 0, 240, 200)));
    root.scrollTo = vi.fn((options: ScrollToOptions) => {
      root.scrollLeft = options.left ?? 0;
    }) as unknown as typeof root.scrollTo;
    return root;
  };

  test('next() and previous() snap to the neighbour, wrapping at the ends', () => {
    const root = strip();
    const s = createSnapStrip(root, { autoplay: false });
    s.next();
    expect(root.scrollTo).toHaveBeenLastCalledWith({ left: 250, behavior: 'smooth' });
    s.next();
    expect(root.scrollLeft).toBe(500);
    s.next();
    expect(root.scrollLeft).toBe(0);
    s.previous();
    expect(root.scrollLeft).toBe(500);
    s.destroy();
    expect(root.scrollLeft).toBe(0);
  });

  test('autoplays every 5 s once it shows (after its delay), pauses 2 s after a touch, stops when it leaves', () => {
    vi.useFakeTimers();
    const root = strip();
    const s = createSnapStrip(root);
    vi.advanceTimersByTime(6000);
    expect(root.scrollTo).not.toHaveBeenCalled();
    FakeObserver.all.at(-1)!.fire(true);
    vi.advanceTimersByTime(500 + 5000);
    expect(root.scrollLeft).toBe(250);
    root.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(5000);
    expect(root.scrollLeft).toBe(250);
    window.dispatchEvent(new Event('pointerup'));
    vi.advanceTimersByTime(2000 + 5000);
    expect(root.scrollLeft).toBe(500);
    FakeObserver.all.at(-1)!.fire(false);
    vi.advanceTimersByTime(10000);
    expect(root.scrollLeft).toBe(500);
    s.destroy();
  });

  test('reduced motion: no autoplay, instant jumps', () => {
    vi.useFakeTimers();
    media.reduced = true;
    const root = strip();
    const s = createSnapStrip(root);
    FakeObserver.all.at(-1)?.fire(true);
    vi.advanceTimersByTime(20000);
    expect(root.scrollTo).not.toHaveBeenCalled();
    s.next();
    expect(root.scrollTo).toHaveBeenLastCalledWith({ left: 250, behavior: 'instant' });
    s.destroy();
  });
});

describe('fill-text', () => {
  test('letters go from .2 to full one after another as the text moves from 90 % to 40 % of the screen', () => {
    const el = mount('<p>Hola mundo</p>').firstElementChild as HTMLElement;
    const fill = createFillText(el);
    expect(el.getAttribute('aria-label')).toBe('Hola mundo');
    const chars = [...el.querySelectorAll<HTMLElement>('.mk-fill-char')];
    expect(chars).toHaveLength(9);
    fill.seek(0);
    expect(Number(gsap.getProperty(chars[0]!, 'opacity'))).toBeCloseTo(0.2);
    expect(Number(gsap.getProperty(chars[8]!, 'opacity'))).toBeCloseTo(0.2);
    fill.seek(0.5);
    expect(Number(gsap.getProperty(chars[0]!, 'opacity'))).toBe(1);
    expect(Number(gsap.getProperty(chars[8]!, 'opacity'))).toBeCloseTo(0.2);
    fill.seek(1);
    expect(Number(gsap.getProperty(chars[8]!, 'opacity'))).toBe(1);
    fill.destroy();
    expect(el.innerHTML).toBe('Hola mundo');
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  test('tracks the scroll between "top 90%" and "center 40%"', () => {
    const el = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    // innerHeight 768: top at 90 % (691.2) is the start; centre at 40 % (307.2) the end.
    el.getBoundingClientRect = () => new DOMRect(0, 691.2, 100, 100);
    const fill = createFillText(el);
    expect(fill.progress).toBe(0);
    fill.destroy();
    el.getBoundingClientRect = () => new DOMRect(0, 257.2, 100, 100);
    const done = createFillText(el);
    expect(done.progress).toBe(1);
    done.destroy();
  });

  test('reduced motion: the text stays whole and full', () => {
    media.reduced = true;
    const el = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    const fill = createFillText(el);
    expect(el.innerHTML).toBe('Hola');
    fill.destroy();
  });
});
