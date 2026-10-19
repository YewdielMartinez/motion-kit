import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount } from './helpers';
import { media } from './setup';
import {
  TIMING,
  createCascade,
  createContrast,
  createMarquee,
  createDepthGrid,
  createFrameZoom,
  createLetters,
  createMaskText,
  createParallax,
  createTextRoll,
  gsap,
  springDuration,
} from '../src';

/** A controllable IntersectionObserver (the setup one never fires). */
class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  disconnected = false;
  constructor(
    public callback: IntersectionObserverCallback,
    public options: IntersectionObserverInit = {},
  ) {
    FakeObserver.all.push(this);
  }
  observe(target: Element) {
    this.targets.push(target);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  takeRecords() {
    return [];
  }
  fireFor(target: Element, isIntersecting: boolean) {
    this.callback([{ target, isIntersecting } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
  fire(isIntersecting: boolean, ratio = isIntersecting ? 1 : 0) {
    const entries = this.targets.map((target) => ({
      target,
      isIntersecting,
      intersectionRatio: ratio,
      intersectionRect: { height: ratio * 100 } as DOMRectReadOnly,
      rootBounds: { height: 1000 } as DOMRectReadOnly,
      boundingClientRect: { height: 100 } as DOMRectReadOnly,
      time: 0,
    }));
    this.callback(entries as unknown as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

beforeEach(() => {
  FakeObserver.all = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  media.reduced = false;
  document.documentElement.classList.remove('mk-failed');
});

const y = (el: Element) => Number(gsap.getProperty(el, 'yPercent'));
const finish = (targets: Element[]) => gsap.getTweensOf(targets).forEach((tween) => tween.progress(1));

describe('mask-text', () => {
  test('splits into masked lines, hides them and plays / hides on demand', () => {
    const host = mount('<h2>Hola mundo bonito</h2>');
    const el = host.querySelector('h2')!;
    const original = el.innerHTML;
    const text = createMaskText(el, { trigger: 'manual' });
    expect(el.getAttribute('aria-label')).toBe('Hola mundo bonito');
    const lines = text.split!.lines as HTMLElement[];
    expect(lines.length).toBeGreaterThan(0);
    expect(text.split!.masks.length).toBe(lines.length);
    expect(lines.map(y)).toEqual(lines.map(() => 100));
    text.play();
    const tween = gsap.getTweensOf(lines)[0]!;
    expect(tween.duration()).toBeCloseTo(1.2);
    expect(tween.delay()).toBeCloseTo(0.1);
    finish(lines);
    expect(lines.map(y)).toEqual(lines.map(() => 0));
    text.hide();
    expect((gsap.getTweensOf(lines)[0]!.vars.stagger as { each: number }).each).toBe(0.002);
    text.destroy();
    expect(el.innerHTML).toBe(original);
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  test('scroll: plays at 80 % visible, hides again when it leaves; once keeps it', () => {
    const el = mount('<p>Texto que entra</p>').firstElementChild as HTMLElement;
    const text = createMaskText(el, { by: 'words' });
    const observer = FakeObserver.all.at(-1)!;
    expect(observer.options.threshold).toContain(0.8);
    const words = text.split!.words as HTMLElement[];
    observer.fire(true, 0.5);
    expect(gsap.getTweensOf(words)).toHaveLength(0);
    observer.fire(true, 0.9);
    expect(gsap.getTweensOf(words).length).toBeGreaterThan(0);
    finish(words);
    observer.fire(false);
    expect(words.map(y)).toEqual(words.map(() => 100));
    text.destroy();

    const once = createMaskText(mount('<p>Una vez</p>').firstElementChild as HTMLElement, { once: true });
    const onceObserver = FakeObserver.all.at(-1)!;
    onceObserver.fire(true, 1);
    expect(onceObserver.disconnected).toBe(true);
    once.destroy();
  });

  test('reduced motion: nothing is split', () => {
    media.reduced = true;
    const el = mount('<p>Quieto</p>').firstElementChild as HTMLElement;
    const text = createMaskText(el);
    expect(text.split).toBeNull();
    expect(el.innerHTML).toBe('Quieto');
    expect(() => text.play()).not.toThrow();
    text.destroy();
  });
});

describe('cascade', () => {
  const markup = `<div data-mk-delay="0.2">
    <span data-mk-cascade="rule"></span>
    <span data-mk-cascade="rule"></span>
    <p data-mk-cascade="fade">Texto</p>
    <span style="overflow: hidden"><span data-mk-cascade="rise">Sube</span></span>
  </div>`;

  test("sets Siena's start states and plays each 0.03 s after the previous", () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const cascade = createCascade(root, { trigger: 'manual' });
    const [ruleA, ruleB, fade, rise] = [...root.querySelectorAll<HTMLElement>('[data-mk-cascade]')];
    expect(gsap.getProperty(ruleA!, 'scaleX')).toBe(0);
    expect(ruleA!.style.transformOrigin).toBe('0% 50%');
    expect(ruleB!.style.transformOrigin).toBe('100% 50%');
    expect(fade!.style.visibility).toBe('hidden');
    expect(y(rise!)).toBe(200);
    cascade.play();
    const delays = [ruleA, ruleB, fade, rise].map((item) => gsap.getTweensOf(item!)[0]!.delay());
    expect(delays.map((delay) => Number(delay.toFixed(2)))).toEqual([0.2, 0.23, 0.26, 0.29]);
    expect(gsap.getTweensOf(ruleA!)[0]!.duration()).toBeCloseTo(1.2);
    finish([ruleA!, ruleB!, fade!, rise!]);
    expect(gsap.getProperty(ruleA!, 'scaleX')).toBe(1);
    cascade.reset();
    expect(gsap.getProperty(ruleA!, 'scaleX')).toBe(0);
    expect(fade!.style.visibility).toBe('hidden');
    expect(y(rise!)).toBe(200);
    cascade.destroy();
    expect([ruleA, ruleB, fade, rise].map((item) => item!.getAttribute('style'))).toEqual([null, null, null, null]);
  });

  test("scroll: plays once 30 % shows; leaving resets every child (Siena's isOut) unless once", () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const cascade = createCascade(root);
    const observer = FakeObserver.all.at(-1)!;
    expect(observer.options.threshold).toContain(0.3);
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-cascade]')];
    // Firefox and Safari report the first pixel as intersecting.
    observer.fire(true, 0.1);
    expect(gsap.getTweensOf(items)).toHaveLength(0);
    observer.fire(true, 0.4);
    expect(gsap.getTweensOf(items)).toHaveLength(4);
    finish(items);
    observer.fire(false);
    expect(gsap.getProperty(items[0]!, 'scaleX')).toBe(0);
    expect(items[2]!.style.visibility).toBe('hidden');
    expect(y(items[3]!)).toBe(200);
    cascade.destroy();
    const once = createCascade(root, { once: true });
    const onceObserver = FakeObserver.all.at(-1)!;
    onceObserver.fire(true);
    finish(items);
    onceObserver.fire(false);
    expect(y(items[3]!)).toBe(0);
    once.destroy();
  });

  test('reduced motion: no start states', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const cascade = createCascade(root);
    expect([...root.querySelectorAll('[data-mk-cascade]')].map((item) => item.getAttribute('style'))).toEqual([null, null, null, null]);
    cascade.destroy();
  });
});

describe('text-roll', () => {
  test('every letter gets a face and a copy that turn 8–14 times; play() spins them back to the same letter', () => {
    const el = mount('<h1>Siena</h1>').firstElementChild as HTMLElement;
    const roll = createTextRoll(el, { trigger: 'manual' });
    expect(el.getAttribute('aria-label')).toBe('Siena');
    const chars = [...el.querySelectorAll('.mk-roll-char')];
    expect(chars).toHaveLength(5);
    expect(chars.every((char) => char.querySelectorAll('.mk-roll-face').length === 2)).toBe(true);
    expect(roll.timelines).toHaveLength(5);
    for (const timeline of roll.timelines) {
      expect(timeline.duration()).toBeGreaterThanOrEqual(9);
      expect(timeline.duration()).toBeLessThanOrEqual(15);
    }
    roll.play();
    const envelope = gsap.getTweensOf(roll.timelines)[0]!;
    expect(envelope.vars.duration).toBe(2);
    envelope.progress(1);
    expect(roll.timelines.every((timeline) => timeline.progress() === 0)).toBe(true);
    roll.destroy();
    expect(el.innerHTML).toBe('Siena');
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  test('interval: repeats every 6 s while visible', () => {
    vi.useFakeTimers();
    const el = mount('<h1>Roll</h1>').firstElementChild as HTMLElement;
    const roll = createTextRoll(el, { trigger: 'manual', interval: 6000 });
    FakeObserver.all.at(-1)!.fire(true);
    expect(gsap.getTweensOf(roll.timelines)).toHaveLength(0);
    vi.advanceTimersByTime(6000);
    expect(gsap.getTweensOf(roll.timelines)).toHaveLength(1);
    roll.destroy();
    vi.useRealTimers();
  });

  test('reduced motion: the text stays as it is', () => {
    media.reduced = true;
    const el = mount('<h1>Quieto</h1>').firstElementChild as HTMLElement;
    const roll = createTextRoll(el);
    expect(el.innerHTML).toBe('Quieto');
    expect(roll.timelines).toHaveLength(0);
    roll.destroy();
  });
});

describe('letters', () => {
  test("scale: on hover every letter springs to 1.3 / −5 px (Dousan's 300/10), 30 ms apart, and back", () => {
    const el = mount('<h1>Hola</h1>').firstElementChild as HTMLElement;
    const letters = createLetters(el, { effect: 'scale' });
    const chars = [...el.querySelectorAll<HTMLElement>('.mk-letter')];
    expect(chars).toHaveLength(4);
    el.dispatchEvent(new Event('pointerenter'));
    const tweens = chars.map((char) => gsap.getTweensOf(char)[0]!);
    expect(tweens.map((tween) => Number(tween.delay().toFixed(2)))).toEqual([0, 0.03, 0.06, 0.09]);
    expect(tweens[0]!.vars.scale).toBe(1.3);
    expect(tweens[0]!.vars.y).toBe(-5);
    expect(tweens[0]!.duration()).toBeCloseTo(springDuration(...TIMING.springs.letters));
    el.dispatchEvent(new Event('pointerleave'));
    expect(gsap.getTweensOf(chars[0]!)[0]!.vars.scale).toBe(1);
    letters.destroy();
    expect(el.innerHTML).toBe('Hola');
  });

  test("blink: each letter flashes a pastel with Dousan's delays and repeats once", () => {
    const el = mount('<h1>impactful</h1>').firstElementChild as HTMLElement;
    const letters = createLetters(el, { effect: 'blink', autoplay: false });
    letters.play();
    const chars = [...el.querySelectorAll<HTMLElement>('.mk-letter')];
    const tweens = chars.map((char) => gsap.getTweensOf(char)[0]!);
    expect(tweens.map((tween) => tween.delay())).toEqual([...TIMING.letters.blinkDelays]);
    expect(tweens[0]!.repeat()).toBe(1);
    expect(tweens[0]!.vars.repeatDelay).toBe(0.1);
    letters.destroy();
  });

  test('reduced motion: nothing is split', () => {
    media.reduced = true;
    const el = mount('<h1>Hola</h1>').firstElementChild as HTMLElement;
    const letters = createLetters(el, { effect: 'scale' });
    expect(el.innerHTML).toBe('Hola');
    letters.destroy();
  });
});

describe('parallax', () => {
  test('the picture travels −10 % → 10 % at scale 1.2 (Siena), ±20 % at 1.3 with amount 2', () => {
    const host = mount('<figure class="photo"><img alt="" src="data:,"></figure>');
    const root = host.querySelector('figure')!;
    const img = root.querySelector('img')!;
    const parallax = createParallax(root);
    expect(root.style.overflow).toBe('clip');
    parallax.seek(0);
    expect(img.style.transform).toBe('translateY(-10%) scale(1.2)');
    parallax.seek(0.5);
    expect(img.style.transform).toBe('translateY(0%) scale(1.2)');
    parallax.seek(1);
    expect(img.style.transform).toBe('translateY(10%) scale(1.2)');
    parallax.destroy();
    expect(img.hasAttribute('style')).toBe(false);
    expect(root.hasAttribute('style')).toBe(false);
    const strong = createParallax(root, { amount: 2 });
    strong.seek(0);
    expect(img.style.transform).toBe('translateY(-20%) scale(1.3)');
    strong.destroy();
  });

  test('follows the page as it scrolls (no lag of its own) and starts at −10 % at the top of the page', () => {
    const root = mount('<figure><img alt="" src="data:,"></figure>').querySelector('figure')!;
    const img = root.querySelector('img')!;
    root.getBoundingClientRect = () => new DOMRect(0, 0, 100, 200);
    const parallax = createParallax(root);
    // Siena: a picture at the top of the page tracks from "top top", so it starts at the beginning.
    expect(img.style.transform).toBe('translateY(-10%) scale(1.2)');
    parallax.destroy();
    root.getBoundingClientRect = () => new DOMRect(0, 900, 100, 200);
    const below = createParallax(root);
    expect(img.style.transform).toBe('translateY(-10%) scale(1.2)');
    FakeObserver.all.at(-1)!.fire(true);
    root.getBoundingClientRect = () => new DOMRect(0, 284, 100, 200); // halfway through the screen
    gsap.ticker.tick();
    expect(img.style.transform).toBe('translateY(0%) scale(1.2)');
    below.destroy();
  });

  test('marks the page ready and keeps moving after the safety net gave up (it hides nothing)', () => {
    const html = document.documentElement;
    html.classList.remove('mk-ready');
    html.classList.add('mk-failed');
    const root = mount('<figure><img alt="" src="data:,"></figure>').querySelector('figure')!;
    const parallax = createParallax(root);
    expect(html.classList.contains('mk-ready')).toBe(true);
    parallax.seek(0);
    expect(root.querySelector('img')!.style.transform).toBe('translateY(-10%) scale(1.2)');
    parallax.destroy();
    html.classList.remove('mk-failed');
  });

  test('reduced motion: centred and still', () => {
    media.reduced = true;
    const root = mount('<figure><img alt="" src="data:,"></figure>').querySelector('figure')!;
    const parallax = createParallax(root);
    parallax.seek(1);
    expect(root.querySelector('img')!.style.transform).toBe('translateY(0%) scale(1.2)');
    parallax.destroy();
  });
});

describe('depth-grid', () => {
  const grid = () => {
    const root = mount('<div class="grid"><i></i><i></i><i></i><i></i></div>').firstElementChild as HTMLElement;
    root.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
    const boxes = [
      new DOMRect(0, 0, 100, 100),
      new DOMRect(300, 0, 100, 100),
      new DOMRect(0, 300, 100, 100),
      new DOMRect(150, 150, 100, 100),
    ];
    [...root.children].forEach((child, i) => ((child as HTMLElement).getBoundingClientRect = () => boxes[i]!));
    return root;
  };

  test('children start far out and deep, then gather into the grid as it scrolls', () => {
    const root = grid();
    const depth = createDepthGrid(root);
    expect(root.style.perspective).toBe('600px');
    const [corner, , , centre] = [...root.children] as HTMLElement[];
    depth.seek(0);
    expect(Number(gsap.getProperty(corner!, 'x'))).toBeLessThan(-600);
    expect(Number(gsap.getProperty(corner!, 'z'))).toBeLessThan(-2000);
    expect(Number(gsap.getProperty(corner!, 'opacity'))).toBeCloseTo(0.05);
    expect(Number(gsap.getProperty(corner!, 'scale'))).toBeCloseTo(0.4);
    expect(Math.abs(Number(gsap.getProperty(centre!, 'z')))).toBeLessThan(1);
    depth.seek(1);
    expect(Number(gsap.getProperty(corner!, 'z'))).toBe(0);
    expect(Number(gsap.getProperty(corner!, 'opacity'))).toBe(1);
    expect(Number(gsap.getProperty(corner!, 'scale'))).toBe(1);
    depth.destroy();
    expect([...root.children].map((child) => child.getAttribute('style'))).toEqual([null, null, null, null]);
    expect(root.hasAttribute('style')).toBe(false);
  });

  test('reduced motion: already assembled', () => {
    media.reduced = true;
    const root = grid();
    const depth = createDepthGrid(root);
    expect([...root.children].map((child) => child.getAttribute('style'))).toEqual([null, null, null, null]);
    depth.destroy();
  });
});

describe('frame-zoom', () => {
  test('the frame shrinks to 80 % and the picture grows to 130 % as it leaves; open() brings it back', () => {
    const root = mount('<div class="frame"><img alt="" src="data:,"></div>').firstElementChild as HTMLElement;
    const img = root.querySelector('img')!;
    const zoom = createFrameZoom(root);
    zoom.seek(0);
    expect(root.style.transform).toBe('scale(1)');
    expect(img.style.transform).toBe('scale(1.1)');
    zoom.seek(1);
    expect(root.style.transform).toBe('scale(0.8)');
    expect(img.style.transform).toBe('scale(1.3)');
    zoom.open(true);
    gsap.getTweensOf(zoom.state)[0]!.progress(1);
    expect(root.style.transform).toBe('scale(1)');
    expect(img.style.transform).toBe('scale(1.1)');
    zoom.destroy();
    expect(root.hasAttribute('style')).toBe(false);
    expect(img.hasAttribute('style')).toBe(false);
  });

  test("Siena's range: full as it enters at the bottom, 90 % halfway through the screen, 80 % as it leaves", () => {
    const root = mount('<div><img alt="" src="data:,"></div>').firstElementChild as HTMLElement;
    const img = root.querySelector('img')!;
    root.getBoundingClientRect = () => new DOMRect(0, 768, 100, 200);
    const zoom = createFrameZoom(root);
    expect(root.style.transform).toBe('scale(1)');
    FakeObserver.all.at(-1)!.fire(true);
    root.getBoundingClientRect = () => new DOMRect(0, 284, 100, 200);
    gsap.ticker.tick();
    expect(root.style.transform).toBe('scale(0.9)');
    expect(img.style.transform).toBe('scale(1.2)');
    zoom.open(true);
    gsap.getTweensOf(zoom.state)[0]!.progress(1);
    expect(root.style.transform).toBe('scale(1)');
    zoom.destroy();
  });

  test('keeps moving after the safety net gave up', () => {
    document.documentElement.classList.add('mk-failed');
    const root = mount('<div><img alt="" src="data:,"></div>').firstElementChild as HTMLElement;
    const zoom = createFrameZoom(root);
    zoom.seek(1);
    expect(root.style.transform).toBe('scale(0.8)');
    zoom.destroy();
    document.documentElement.classList.remove('mk-failed');
  });

  test('reduced motion: the full frame', () => {
    media.reduced = true;
    const root = mount('<div><img alt="" src="data:,"></div>').firstElementChild as HTMLElement;
    const zoom = createFrameZoom(root);
    zoom.seek(1);
    expect(root.style.transform).toBe('scale(1)');
    zoom.destroy();
  });
});

describe('contrast', () => {
  test('the header takes the tone of the section under the top 10 % of the screen', () => {
    const host = mount('<header>Logo</header><section data-mk-tone="dark">a</section><section data-mk-tone="light">b</section>');
    const header = host.querySelector('header')!;
    const [dark, light] = [...host.querySelectorAll('section')];
    const contrast = createContrast(header);
    const observer = FakeObserver.all.at(-1)!;
    expect(observer.options.rootMargin).toBe('0% 0% -90% 0%');
    expect(observer.targets).toEqual([dark, light]);
    observer.fireFor(dark!, true);
    expect(header.dataset.mkOn).toBe('dark');
    observer.fireFor(light!, true);
    observer.fireFor(dark!, false);
    expect(header.dataset.mkOn).toBe('light');
    expect(contrast.tone).toBe('light');
    observer.fireFor(light!, false);
    observer.fireFor(dark!, true);
    expect(header.dataset.mkOn).toBe('dark');
    contrast.destroy();
    expect(header.hasAttribute('data-mk-on')).toBe(false);
    expect(observer.disconnected).toBe(true);
  });
});

describe('marquee', () => {
  test('copies the group (hidden from readers) and runs 2 s per item (Siena)', () => {
    const root = mount('<div><ul><li>a</li><li>b</li><li>c</li></ul></div>').firstElementChild as HTMLElement;
    const marquee = createMarquee(root, { axis: 'y', reverse: true });
    expect(root.children).toHaveLength(6);
    const copies = [...root.children].slice(1) as HTMLElement[];
    expect(copies.every((copy) => copy.getAttribute('aria-hidden') === 'true' && copy.inert)).toBe(true);
    expect(root.style.getPropertyValue('--mk-marquee-duration')).toBe('6s');
    expect(root.className).toBe('mk-marquee mk-marquee--y mk-marquee--reverse');
    marquee.destroy();
    expect(root.children).toHaveLength(1);
    expect(root.hasAttribute('class')).toBe(false);
    expect(root.hasAttribute('style')).toBe(false);
    const long = mount(`<div><ul>${'<li>x</li>'.repeat(20)}</ul></div>`).firstElementChild as HTMLElement;
    const capped = createMarquee(long);
    expect(long.style.getPropertyValue('--mk-marquee-duration')).toBe('28s');
    capped.destroy();
  });

  test('reduced motion: no copies', () => {
    media.reduced = true;
    const root = mount('<div><ul><li>a</li></ul></div>').firstElementChild as HTMLElement;
    const marquee = createMarquee(root);
    expect(root.children).toHaveLength(1);
    marquee.destroy();
  });
});
