import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from './helpers';
import { media } from './setup';
import { createWeightHover } from '../src/recipes/weight-hover/create-weight-hover';
import { clipHalfPlane, createSticker } from '../src/recipes/sticker/create-sticker';
import { createScrollDock } from '../src/recipes/scroll-dock/create-scroll-dock';
import { createLocalClock } from '../src/recipes/local-clock/create-local-clock';
import { addMonths, monthWeeks, toDate, weekdayNames, dayKey } from '../src/core/dates';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

const frames = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));
const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'mouse' }));

describe('dates', () => {
  test('local days, month weeks and clamped months', () => {
    expect(dayKey(toDate('2026-10-23'))).toBe('2026-10-23');
    expect(monthWeeks(toDate('2026-10-23'), 0)).toHaveLength(5);
    expect(monthWeeks(toDate('2026-08-01'), 0)).toHaveLength(6);
    expect(dayKey(monthWeeks(toDate('2026-10-23'), 1)[0][0])).toBe('2026-09-28');
    expect(dayKey(addMonths(toDate('2026-01-31'), 1))).toBe('2026-02-28');
    expect(weekdayNames('es', 1, 'short')[0]).toMatch(/^lun/);
    expect(dayKey(toDate('nonsense', new Date(2026, 0, 2)))).toBe('2026-01-02');
  });
});

describe('weight-hover', () => {
  test('splits letters behind one screen-reader copy and thins them near the pointer', async () => {
    const root = mount('<h2 class="mk-weight-hover">SAY<br>HELLO</h2>').firstElementChild as HTMLElement;
    const before = root.innerHTML;
    const instance = createWeightHover(root, { rest: 900, near: 200, radius: 400 });
    // <br> is a word break for screen readers too.
    expect(root.querySelector('.mk-sr-only')!.textContent).toBe('SAY HELLO');
    const letters = root.querySelectorAll<HTMLElement>('[data-mk-weight-char]');
    expect(letters).toHaveLength(8);
    expect(root.querySelector('br')).not.toBeNull();
    expect(root.querySelector('.mk-weight-hover__visual')!.getAttribute('aria-hidden')).toBe('true');
    expect(letters[0].style.fontVariationSettings).toBe('"wght" 900.0');
    instance.pointAt({ x: 0, y: 0 });
    await frames(200);
    const weight = parseFloat(letters[0].style.fontVariationSettings.split(' ')[1]);
    expect(weight).toBeLessThan(800);
    instance.destroy();
    instance.destroy();
    expect(root.innerHTML).toBe(before);
  });

  test('does nothing with reduced motion', () => {
    media.reduced = true;
    const root = mount('<p>Hola</p>').firstElementChild as HTMLElement;
    const instance = createWeightHover(root);
    expect(root.querySelector('[data-mk-weight-char]')).toBeNull();
    instance.destroy();
    expect(root.outerHTML).toBe('<p>Hola</p>');
  });
});

describe('sticker', () => {
  test('clipHalfPlane keeps the side the normal points to', () => {
    const rect = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 60 }, { x: 0, y: 60 }];
    const left = clipHalfPlane(rect, { x: 150, y: 30 }, { x: -1, y: 0 });
    expect(Math.max(...left.map((p) => p.x))).toBe(150);
    expect(clipHalfPlane(rect, { x: 500, y: 30 }, { x: 1, y: 0 })).toHaveLength(0);
  });

  const make = (options = {}) => {
    const host = mount('<div class="mk-sticker" style="--mk-sticker-rot: 0deg"><span class="mk-sticker__pill">hey!</span></div>');
    const root = host.firstElementChild as HTMLElement;
    const before = root.outerHTML;
    const instance = createSticker(root, { holo: false, returnDelay: 0, ...options });
    const top = root.querySelector<HTMLElement>('.mk-sticker__top')!;
    Object.defineProperty(top, 'offsetWidth', { value: 200 });
    Object.defineProperty(top, 'offsetHeight', { value: 60 });
    return { host, root, before, instance, top };
  };

  test('wraps the art and restores it', () => {
    const { root, before, instance } = make({ holo: true });
    expect(root.querySelector('.mk-sticker__peel > .mk-sticker__top > .mk-sticker__pill')).not.toBeNull();
    expect(root.hasAttribute('data-mk-holo')).toBe(true);
    instance.destroy();
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('a short drag lifts the edge and lets it stick back', async () => {
    const { root, top, instance } = make();
    pointer(root, 'pointerdown', 90, 0);
    expect(instance.state).toBe('peeling');
    expect(root.hasAttribute('data-mk-peeling')).toBe(true);
    pointer(root, 'pointermove', 40, 0);
    expect(top.style.clipPath).toMatch(/^polygon\(/);
    const back = root.querySelector<HTMLElement>('.mk-sticker__back')!;
    expect(back.style.visibility).toBe('visible');
    // A reflection that flips the flap back over the sticker (negative x scale).
    expect(back.style.transform).toMatch(/^matrix\(-/);
    pointer(document, 'pointerup', 40, 0);
    expect(instance.state).toBe('idle');
    await frames(500);
    expect(top.style.clipPath).toBe('');
    expect(root.hasAttribute('data-mk-peeling')).toBe(false);
    instance.destroy();
  });

  test('pressing freezes the current pose instead of snapping (no jump), and lets go after settling', async () => {
    const { root, instance } = make();
    expect(root.style.transform).toBe('');
    pointer(root, 'pointerdown', 90, 0);
    expect(root.style.transform).not.toBe('');
    expect(root.style.transition).toBe('none');
    pointer(document, 'pointerup', 90, 0);
    await frames(500);
    expect(root.style.transform).toBe('');
    expect(root.style.transition).toBe('');
    instance.destroy();
  });

  test('a press lifts the edge a little right away', () => {
    const { root, top, instance } = make();
    pointer(root, 'pointerdown', 90, 0);
    expect(top.style.clipPath).toMatch(/^polygon\(/);
    expect(root.querySelector<HTMLElement>('.mk-sticker__back')!.style.visibility).toBe('visible');
    instance.destroy();
  });

  test('pulling outward peels progressively instead of flipping the whole sticker', () => {
    const { root, top, instance } = make();
    pointer(root, 'pointerdown', 90, 0);
    pointer(root, 'pointermove', 110, 0);
    expect(instance.state).toBe('peeling');
    expect(top.style.clipPath).toMatch(/^polygon\(/);
    expect(top.style.clipPath).not.toBe('polygon(0 0, 0 0, 0 0)');
    instance.destroy();
  });

  test('a short sideways drag stays peeling; a long one takes it off', () => {
    const { root, instance } = make();
    pointer(root, 'pointerdown', 90, 0);
    pointer(root, 'pointermove', 90, 50);
    expect(instance.state).toBe('peeling');
    pointer(root, 'pointermove', 90, 130);
    expect(instance.state).toBe('carried');
    instance.destroy();
  });

  test('a press in the middle waits for the drag to pick the corner, then peels instead of tearing off', () => {
    const { root, top, instance } = make();
    // Local (100, 30) is the centre of the 200×60 sticker (jsdom boxes sit at 0,0).
    pointer(root, 'pointerdown', 0, 0);
    expect(instance.state).toBe('peeling');
    expect(top.style.clipPath).toBe('');
    pointer(root, 'pointermove', -20, 0);
    expect(instance.state).toBe('peeling');
    expect(top.style.clipPath).toMatch(/^polygon\(/);
    // Dragging left lifts the right-hand end: the stuck part keeps the left edge and loses the right.
    const xs = [...top.style.clipPath.matchAll(/([\d.]+)px ([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(Math.min(...xs)).toBe(0);
    expect(Math.max(...xs)).toBeLessThan(200);
    expect(Math.max(...xs)).toBeGreaterThan(150);
    instance.destroy();
  });

  test('the back is a shaded face clipped inside a shadowed, reflected layer', () => {
    const { root, instance } = make();
    pointer(root, 'pointerdown', 90, 0);
    pointer(root, 'pointermove', 40, 0);
    const back = root.querySelector<HTMLElement>('.mk-sticker__back')!;
    const face = back.querySelector<HTMLElement>('.mk-sticker__back-face')!;
    expect(face.style.clipPath).toMatch(/^polygon\(/);
    expect(back.style.clipPath).toBe('');
    expect(back.style.getPropertyValue('--mk-sticker-fold')).toMatch(/deg$/);
    instance.destroy();
  });

  test('past half it comes off, falls and returns home', async () => {
    const onPeel = vi.fn();
    const onReturn = vi.fn();
    const { host, root, instance } = make({ onPeel, onReturn });
    pointer(root, 'pointerdown', 90, 0);
    pointer(root, 'pointermove', -200, 0);
    expect(instance.state).toBe('carried');
    expect(onPeel).toHaveBeenCalledTimes(1);
    expect(root.parentElement).toBe(document.body);
    expect(root.style.position).toBe('fixed');
    pointer(document, 'pointermove', -150, 20);
    pointer(document, 'pointerup', -150, 20);
    expect(['falling', 'away', 'idle']).toContain(instance.state);
    await frames(1500);
    expect(instance.state).toBe('idle');
    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(root.parentElement).toBe(host);
    instance.destroy();
  });

  test('keeps an inherited --mk-sticker-scale when it moves to <body>', () => {
    const { root, before, instance } = make();
    const real = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = real(el, pseudo);
      if (el !== root) return style;
      return new Proxy(style, { get: (t, k) => { if (k === 'scale') return '0.6'; const v = Reflect.get(t, k); return typeof v === 'function' ? v.bind(t) : v; } });
    });
    pointer(root, 'pointerdown', 90, 0);
    pointer(root, 'pointermove', -200, 0);
    expect(root.parentElement).toBe(document.body);
    expect(root.style.scale).toBe('0.6');
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('destroy while carried puts it back', () => {
    const { host, root, before, instance } = make();
    pointer(root, 'pointerdown', 90, 0);
    pointer(root, 'pointermove', -200, 0);
    expect(root.parentElement).toBe(document.body);
    instance.destroy();
    expect(root.parentElement).toBe(host);
    expect(root.outerHTML).toBe(before);
  });

  test('peel: false keeps it stuck', () => {
    const { root, instance } = make({ peel: false });
    pointer(root, 'pointerdown', 90, 0);
    expect(instance.state).toBe('idle');
    expect(root.hasAttribute('data-mk-peeling')).toBe(false);
    instance.destroy();
  });
});

describe('scroll-dock', () => {
  test('shows past the threshold and hides at the footer', async () => {
    const host = mount('<div class="scroller"><nav class="mk-scroll-dock"><a href="#a">A</a></nav><footer>pie</footer></div>');
    const scroller = host.querySelector<HTMLElement>('.scroller')!;
    const footer = host.querySelector<HTMLElement>('footer')!;
    let scrollTop = 0;
    let footerTop = 2000;
    Object.defineProperty(scroller, 'clientHeight', { value: 500 });
    Object.defineProperty(scroller, 'scrollTop', { get: () => scrollTop });
    scroller.getBoundingClientRect = () => ({ top: 0, bottom: 500, left: 0, right: 300, width: 300, height: 500, x: 0, y: 0, toJSON() {} }) as DOMRect;
    footer.getBoundingClientRect = () => ({ top: footerTop, bottom: footerTop + 100, left: 0, right: 300, width: 300, height: 100, x: 0, y: footerTop, toJSON() {} }) as DOMRect;
    const nav = host.querySelector<HTMLElement>('nav')!;
    const onChange = vi.fn();
    const instance = createScrollDock(nav, { scroller: '.scroller', hideWhen: 'footer', onChange });
    expect(instance.visible).toBe(false);
    scrollTop = 400;
    scroller.dispatchEvent(new Event('scroll'));
    await frames(40);
    expect(instance.visible).toBe(true);
    expect(nav.hasAttribute('data-mk-visible')).toBe(true);
    footerTop = 400;
    scroller.dispatchEvent(new Event('scroll'));
    await frames(40);
    expect(instance.visible).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(2);
    instance.destroy();
    expect(nav.hasAttribute('data-mk-ready')).toBe(false);
  });
});

describe('local-clock', () => {
  test('shows the zone time, follows the minute and restores the text', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-23T23:52:10Z'));
    const root = mount('<time>--:--</time>').firstElementChild as HTMLElement;
    const instance = createLocalClock(root, { timeZone: 'UTC' });
    expect(root.textContent).toBe('23:52');
    expect(root.getAttribute('datetime')).toBe('2026-10-23T23:52:10.000Z');
    vi.advanceTimersByTime(60_000);
    expect(instance.text).toBe('23:53');
    instance.destroy();
    expect(root.outerHTML).toBe('<time>--:--</time>');
  });

  test('an unknown zone falls back instead of throwing', () => {
    const root = mount('<span></span>').firstElementChild as HTMLElement;
    const instance = createLocalClock(root, { timeZone: 'Mars/Olympus' });
    expect(root.textContent).toMatch(/\d{2}:\d{2}/);
    instance.destroy();
  });
});
