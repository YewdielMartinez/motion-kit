import { afterEach, describe, expect, test, vi } from 'vitest';
import { media } from './setup';
import { clean, mount } from './helpers';
import {
  createCurvedCarousel,
  createFitText,
  createFlow,
  createPile,
  createPop,
  createRadialMenu,
  createSpringCards,
  createStretchFooter,
  createWords,
  createTabs,
  createCounter,
  createDetails,
  createReveal,
  createReflow,
  createSlotText,
  pileLayers,
  pileStyle,
  type Instance,
} from '../src';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const cases: Array<[string, string, (el: HTMLElement) => Instance]> = [
  [
    'spring-cards',
    '<div data-mk="spring-cards"><div data-mk-card><div class="mk-card__shadow"></div><img alt=""></div><div data-mk-card><img alt=""></div></div>',
    (el) => createSpringCards(el),
  ],
  [
    'curved-carousel',
    '<div data-mk="curved-carousel"><button data-mk-slide>A</button><button data-mk-slide>B</button><button data-mk-slide>C</button></div>',
    (el) => createCurvedCarousel(el),
  ],
  [
    'pile',
    '<button class="mk-pile" data-mk="pile"><span class="mk-pile__stack"><span class="mk-pile__layer"><span class="mk-pile__media"></span></span></span></button>',
    (el) => createPile(el),
  ],
  ['words', '<h2 data-mk="words">Hello brave world</h2>', (el) => createWords(el)],
  ['flow', '<div data-mk="flow"><p>a</p><p>b</p></div>', (el) => createFlow(el, { trigger: 'load' })],
  ['pop', '<img data-mk="pop" alt="">', (el) => createPop(el, { trigger: 'load' })],
  ['fit-text', '<h1><span data-mk="fit-text">Portfolio</span></h1>', (el) => createFitText(el)],
  [
    'stretch-footer',
    '<main></main><div data-mk-phantom></div><footer data-mk="stretch-footer"><p data-mk-footer-title>Contact</p></footer>',
    (el) => createStretchFooter(el),
  ],
  [
    'radial-menu',
    '<div data-mk="radial-menu"><button data-mk-toggle aria-expanded="false">o</button><button data-mk-item>1</button><button data-mk-item inert>2</button></div>',
    (el) => createRadialMenu(el),
  ],
  [
    'tabs',
    '<div data-mk="tabs"><button data-mk-tab>A</button><button data-mk-tab aria-selected="true">B</button><span data-mk-indicator></span></div>',
    (el) => createTabs(el),
  ],
  ['counter', '<span data-mk="counter" data-mk-to="10">0</span>', (el) => createCounter(el, { to: 10, trigger: 'load' })],
  ['details', '<div data-mk="details"><details><summary>S</summary><p>c</p></details></div>', (el) => createDetails(el)],
  ['reveal', '<div data-mk="reveal"><p>x</p></div>', (el) => createReveal(el, { trigger: 'load' })],
  ['reflow', '<ul data-mk="reflow"><li data-mk-item data-flip-id="a">a</li></ul>', (el) => createReflow(el)],
  ['slot-text', '<span data-mk="slot-text">Hola</span>', (el) => createSlotText(el)],
];

describe.each(cases)('%s', (_name, html, create) => {
  for (const reducedMotion of [false, true]) {
    test(`marks ready and destroy() restores the markup${reducedMotion ? ' (reduced motion)' : ''}`, () => {
      media.reduced = reducedMotion;
      const host = mount(html);
      const before = clean(host.innerHTML);
      const el = host.querySelector<HTMLElement>('[data-mk]')!;
      const instance = create(el);
      expect(el.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy(); // idempotent
      expect(clean(host.innerHTML)).toBe(before);
    });
  }
});

describe('words', () => {
  test('splits on reveal and restores the text on destroy', () => {
    const host = mount('<h2>Hello brave world</h2>');
    const el = host.querySelector('h2')!;
    const words = createWords(el, { trigger: 'manual' });
    words.reveal();
    expect(el.querySelectorAll('.mk-w')).toHaveLength(3);
    words.destroy();
    expect(el.querySelectorAll('.mk-w')).toHaveLength(0);
    expect(el.textContent).toBe('Hello brave world');
  });

  test('replace() swaps the text', () => {
    const el = mount('<p>uno dos</p>').querySelector('p')!;
    const words = createWords(el, { trigger: 'manual' });
    words.reveal();
    words.replace(() => (el.textContent = 'one two three'));
    expect(el.textContent?.replace(/\s+/g, ' ').trim()).toBe('one two three');
    words.destroy();
  });

  test('does not split under reduced motion', () => {
    media.reduced = true;
    const el = mount('<h2>Hello brave world</h2>').querySelector('h2')!;
    const words = createWords(el, { trigger: 'manual' });
    words.reveal();
    expect(el.querySelectorAll('.mk-w')).toHaveLength(0);
    words.destroy();
  });
});

describe('curved-carousel', () => {
  const markup = '<div><button data-mk-slide>A</button><button data-mk-slide>B</button><button data-mk-slide>C</button></div>';

  test('goTo / next / prev wrap around (reduced motion jumps directly)', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const carousel = createCurvedCarousel(root);
    expect(carousel.index).toBe(0);
    carousel.goTo(2);
    expect(carousel.index).toBe(2);
    carousel.next();
    expect(carousel.index).toBe(0);
    carousel.prev();
    expect(carousel.index).toBe(2);
    carousel.destroy();
  });

  test('a click on a slide calls onSelect with its index', () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const onSelect = vi.fn();
    const carousel = createCurvedCarousel(root, { onSelect });
    root.querySelectorAll<HTMLElement>('[data-mk-slide]')[1]!.click();
    expect(onSelect).toHaveBeenCalledWith(1, root.children[1]);
    carousel.destroy();
  });
});

describe('radial-menu', () => {
  test('toggles, closes on Escape and keeps closed options inert', () => {
    const root = mount(
      '<div><button data-mk-toggle>o</button><button data-mk-item>1</button><button data-mk-item>2</button></div>',
    ).firstElementChild as HTMLElement;
    const menu = createRadialMenu(root);
    const items = root.querySelectorAll<HTMLElement>('[data-mk-item]');
    expect(items[0]!.inert).toBe(true);
    menu.toggle();
    expect(menu.isOpen).toBe(true);
    expect(root.hasAttribute('data-mk-open')).toBe(true);
    expect(items[0]!.inert).toBe(false);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(menu.isOpen).toBe(false);
    menu.destroy();
  });
});

describe('tabs', () => {
  test('click and arrow keys select, update aria-selected and emit mk:tab', () => {
    const root = mount(
      '<div><button data-mk-tab>A</button><button data-mk-tab aria-selected="true">B</button><button data-mk-tab>C</button></div>',
    ).firstElementChild as HTMLElement;
    const onTab = vi.fn();
    root.addEventListener('mk:tab', (event) => onTab((event as CustomEvent).detail.index));
    const tabs = createTabs(root);
    const buttons = root.querySelectorAll<HTMLElement>('[data-mk-tab]');
    expect(tabs.index).toBe(1);
    buttons[0]!.click();
    expect(buttons[0]!.getAttribute('aria-selected')).toBe('true');
    expect(buttons[1]!.getAttribute('aria-selected')).toBe('false');
    expect(onTab).toHaveBeenLastCalledWith(0);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tabs.index).toBe(1);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(tabs.index).toBe(2);
    tabs.destroy();
  });
});

describe('slot-text', () => {
  test('set() rewrites the letters and the accessible copy (reduced)', () => {
    media.reduced = true;
    const el = mount('<span>Hola</span>').querySelector('span')!;
    const slot = createSlotText(el);
    slot.set('Adiós');
    expect(el.querySelector('.mk-sr-only')!.textContent).toBe('Adiós');
    const faces = [...el.querySelectorAll('.mk-slot__face')].map((face) => face.textContent).join('');
    expect(faces).toBe('Adiós');
    slot.destroy();
    expect(el.innerHTML).toBe('Adiós');
  });
});

describe('counter', () => {
  test('set() writes the formatted value (reduced)', () => {
    media.reduced = true;
    const el = mount('<span>0</span>').querySelector('span')!;
    const counter = createCounter(el, { prefix: '$' });
    counter.set(5);
    expect(el.textContent).toBe('$5');
    counter.destroy();
    expect(el.textContent).toBe('0');
  });
});

describe('pile helpers', () => {
  test('pileStyle writes the three custom properties', () => {
    const [back] = pileLayers(2, 3);
    expect(pileStyle(back!)).toMatch(/^--mk-rot:-?\d+\.\d{2};--mk-px:-?\d+\.\d{2};--mk-py:10$/);
  });
});

describe('missing roots', () => {
  test('return inert instances instead of throwing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => createCurvedCarousel(null).destroy()).not.toThrow();
    expect(() => createSpringCards(null).destroy()).not.toThrow();
    expect(() => createRadialMenu(null).toggle()).not.toThrow();
    warn.mockRestore();
  });
});
