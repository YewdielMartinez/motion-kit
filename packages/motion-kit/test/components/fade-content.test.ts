import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { gsap } from 'gsap';
import { mount } from '../helpers';
import { media } from '../setup';
import { createFadeContent } from '../../src/components/fade-content/engine';

/** An IntersectionObserver the test drives by hand. */
class FakeObserver {
  static all: FakeObserver[] = [];
  targets = new Set<Element>();
  constructor(
    public callback: IntersectionObserverCallback,
    public options: IntersectionObserverInit = {},
  ) {
    FakeObserver.all.push(this);
  }
  observe(el: Element) {
    this.targets.add(el);
  }
  unobserve(el: Element) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
  }
  takeRecords() {
    return [];
  }
  /** Report `els` as fully visible (or gone). */
  fire(els: Element[], visible = true) {
    const entries = els.map((target) => ({ target, isIntersecting: visible, intersectionRatio: visible ? 1 : 0, rootBounds: null, intersectionRect: {} as DOMRectReadOnly, boundingClientRect: {} as DOMRectReadOnly, time: 0 }));
    this.callback(entries as unknown as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

const original = globalThis.IntersectionObserver;
beforeEach(() => {
  FakeObserver.all = [];
  globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  globalThis.IntersectionObserver = original;
  document.body.innerHTML = '';
  media.reduced = false;
});

const finish = (els: Element[]) => {
  for (const el of els) for (const tween of gsap.getTweensOf(el)) tween.progress(1);
};
const latest = () => FakeObserver.all[FakeObserver.all.length - 1]!;

const MARKUP = `<div class="mk-fade-content" style="--x: 1"><h2 data-mk-fade-item>Título</h2><p data-mk-fade-item style="color: red">Texto</p><p>Fijo</p></div>`;

describe('fade-content', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-fade-content"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createFadeContent(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });

    test(`destroy() restores items mid-entrance${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount(MARKUP).firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createFadeContent(root, { rise: 16, blur: 10 });
      instance.play();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('marked items start hidden and enter, staggered, when they show', () => {
    const root = mount(MARKUP).firstElementChild as HTMLElement;
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-fade-item]')];
    const instance = createFadeContent(root, { blur: 10, rise: 16, stagger: 80, threshold: 0.3 });
    expect(items[0]!.style.opacity).toBe('0');
    expect(items[0]!.style.filter).toBe('blur(10px)');
    expect(items[0]!.style.transform).toContain('16px');
    expect(root.querySelector<HTMLElement>('p:not([data-mk-fade-item])')!.getAttribute('style')).toBeNull();
    const observer = latest();
    expect([...observer.targets]).toEqual(items);
    expect(observer.options.threshold).toContain(0.3);
    observer.fire(items);
    const delays = items.map((el) => gsap.getTweensOf(el)[0]!.delay());
    expect(delays[1]! - delays[0]!).toBeCloseTo(0.08);
    // once: they are no longer watched.
    expect(observer.targets.size).toBe(0);
    finish(items);
    expect(items[0]!.getAttribute('style')).toBeNull();
    expect(items[1]!.getAttribute('style')).toBe('color: red');
    expect(instance.shown).toBe(true);
  });

  test('the container itself fades when nothing is marked; eachChild uses the children', () => {
    const root = mount('<section class="mk-fade-content"><p>a</p><p>b</p></section>').firstElementChild as HTMLElement;
    const whole = createFadeContent(root, { initialOpacity: 0.2, blur: 0 });
    expect(root.style.opacity).toBe('0.2');
    expect(root.style.filter).toBe('');
    whole.destroy();
    createFadeContent(root, { eachChild: true });
    expect([...latest().targets]).toEqual([...root.children]);
    expect(root.style.opacity).toBe('');
  });

  test('repeat: leaving resets an item, re-entering plays it again', () => {
    const root = mount(MARKUP).firstElementChild as HTMLElement;
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-fade-item]')];
    createFadeContent(root, { once: false });
    const observer = latest();
    observer.fire(items);
    finish(items);
    expect(items[0]!.style.opacity).toBe('');
    expect(observer.targets.size).toBe(2);
    observer.fire([items[0]!], false);
    expect(items[0]!.style.opacity).toBe('0');
    observer.fire([items[0]!]);
    expect(gsap.getTweensOf(items[0]!)).toHaveLength(1);
  });

  test('reset() hides everything and watches again; play() shows everything now', () => {
    const root = mount(MARKUP).firstElementChild as HTMLElement;
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-fade-item]')];
    const instance = createFadeContent(root);
    latest().fire(items);
    finish(items);
    instance.reset();
    expect(items[1]!.style.opacity).toBe('0');
    expect(instance.shown).toBe(false);
    expect(latest().targets.size).toBe(2);
    instance.play();
    finish(items);
    expect(instance.shown).toBe(true);
    expect(items[0]!.getAttribute('style')).toBeNull();
  });

  test('scrollRoot resolves a selector to the closest scroller', () => {
    const host = mount(`<div data-scroller><div class="mk-fade-content"><p>a</p></div></div>`);
    const root = host.querySelector<HTMLElement>('.mk-fade-content')!;
    createFadeContent(root, { scrollRoot: '[data-scroller]', rootMargin: '10px' });
    expect(latest().options.root).toBe(host.querySelector('[data-scroller]'));
    expect(latest().options.rootMargin).toBe('10px');
  });

  test('trigger load plays at once; manual waits for play()', () => {
    const root = mount(MARKUP).firstElementChild as HTMLElement;
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-fade-item]')];
    const loaded = createFadeContent(root, { trigger: 'load' });
    expect(gsap.getTweensOf(items[0]!)).toHaveLength(1);
    expect(FakeObserver.all).toHaveLength(0);
    loaded.destroy();
    const manual = createFadeContent(root, { trigger: 'manual' });
    expect(items[0]!.style.opacity).toBe('0');
    expect(gsap.getTweensOf(items[0]!)).toHaveLength(0);
    manual.play();
    expect(gsap.getTweensOf(items[0]!)).toHaveLength(1);
  });

  test('reduced motion shows the content at once', () => {
    media.reduced = true;
    const root = mount(MARKUP).firstElementChild as HTMLElement;
    const instance = createFadeContent(root, { blur: 20, rise: 20 });
    expect(root.querySelector<HTMLElement>('[data-mk-fade-item]')!.getAttribute('style')).toBeNull();
    expect(FakeObserver.all).toHaveLength(0);
    expect(instance.shown).toBe(true);
  });
});
