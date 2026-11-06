import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount, clean } from '../helpers';
import { media } from '../setup';
import { createAmbientBar, readColumns, type AmbientBarChangeDetail, type AmbientBarItem } from '../../src/components/ambient-bar/engine';

const ITEMS: AmbientBarItem[] = [
  { value: 'inicio', label: 'Inicio', icon: 'home' },
  { value: 'clips', label: 'Clips', icon: 'video_library', badge: 3 },
  { value: 'buscar', label: 'Buscar', icon: 'search' },
  { value: 'perfil', label: 'Mi perfil', avatar: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
];

const hostOf = (html = '<nav class="mk-ambient-bar"></nav>') => mount(html).firstElementChild as HTMLElement;

/** jsdom lays nothing out: four 100 px tabs side by side. */
function layOut(items: HTMLElement[]) {
  items.forEach((element, i) => {
    Object.defineProperty(element, 'offsetLeft', { configurable: true, value: i * 100 });
    Object.defineProperty(element, 'offsetWidth', { configurable: true, value: 100 });
  });
}

const pointer = (type: string, x: number, y = 0) => new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 }) as unknown as PointerEvent;
function fire(target: EventTarget, type: string, x: number, y = 0) {
  const event = pointer(type, x, y);
  Object.defineProperty(event, 'pointerId', { value: 1 });
  target.dispatchEvent(event);
}

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('ambient-bar: tabs', () => {
  test('builds links in nav mode and marks the current one', () => {
    const root = hostOf();
    const instance = createAmbientBar(root, {
      items: [
        { value: 'a', label: 'Uno', href: '/uno' },
        { value: 'b', label: 'Dos', href: '/dos' },
      ],
      defaultValue: 'b',
    });
    const [first, second] = instance.items;
    expect(first!.localName).toBe('a');
    expect(first!.hasAttribute('aria-current')).toBe(false);
    expect(second!.getAttribute('aria-current')).toBe('page');
    expect(instance.value).toBe('b');
    expect(root.getAttribute('aria-label')).toBe('Principal');
    instance.destroy();
  });

  test('tabs mode: role tablist, buttons even with href, aria-selected', () => {
    const root = hostOf('<div class="mk-ambient-bar"></div>');
    const instance = createAmbientBar(root, { mode: 'tabs', items: [{ label: 'Uno', href: '/uno' }, { label: 'Dos' }] });
    expect(root.getAttribute('role')).toBe('tablist');
    expect(instance.items.map((element) => element.localName)).toEqual(['button', 'button']);
    expect(instance.items.map((element) => element.getAttribute('role'))).toEqual(['tab', 'tab']);
    expect(instance.items.map((element) => element.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    instance.destroy();
  });

  test('takes its tabs from the markup: data-value, the label and data-badge', () => {
    const root = hostOf(`<nav class="mk-ambient-bar">
      <a href="#a" data-value="a"><span class="mk-icon" aria-hidden="true">home</span>Inicio</a>
      <a href="#b" aria-current="page" data-badge="7"><span class="mk-icon" aria-hidden="true">search</span>Buscar</a>
    </nav>`);
    const seen: string[] = [];
    const instance = createAmbientBar(root, { onChange: (value, item) => seen.push(`${value}:${item.label}`) });
    expect(instance.value).toBe('Buscar');
    expect(instance.items[1]!.querySelector('[data-mk-ambient-badge]')!.textContent).toBe('7');
    instance.items[0]!.click();
    expect(seen).toEqual(['a:Inicio']);
    instance.destroy();
  });

  test('a click chooses, once; the chosen tab again does nothing', () => {
    const root = hostOf();
    const onChange = vi.fn();
    const heard: AmbientBarChangeDetail[] = [];
    root.addEventListener('mk:change', (event) => heard.push((event as CustomEvent<AmbientBarChangeDetail>).detail));
    const instance = createAmbientBar(root, { items: ITEMS, onChange });
    instance.items[2]!.click();
    instance.items[2]!.click();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toBe('buscar');
    expect(heard).toHaveLength(1);
    expect(heard[0]).toMatchObject({ value: 'buscar', index: 2 });
    expect(heard[0]!.originalEvent).toBeInstanceOf(Event);
    expect(instance.items[2]!.getAttribute('aria-current')).toBe('true');
    expect(instance.items[0]!.hasAttribute('aria-current')).toBe(false);
    instance.destroy();
  });

  test('select() moves the pill without notifying unless asked', () => {
    const root = hostOf();
    const onChange = vi.fn();
    media.reduced = true;
    const instance = createAmbientBar(root, { items: ITEMS, onChange });
    layOut(instance.items);
    instance.refresh();
    instance.select('clips');
    expect(instance.value).toBe('clips');
    expect(onChange).not.toHaveBeenCalled();
    const pill = root.querySelector<HTMLElement>('[data-mk-ambient-pill]')!;
    // Reduced motion: at its place at once.
    expect(pill.style.transform).toContain('100px');
    expect(pill.style.width).toBe('100px');
    instance.select('perfil', true);
    expect(onChange).toHaveBeenCalledTimes(1);
    instance.destroy();
  });

  test('a disabled tab cannot be chosen, by click or by keyboard', () => {
    const root = hostOf();
    const items = [{ label: 'Uno' }, { label: 'Dos', disabled: true }, { label: 'Tres' }];
    const onChange = vi.fn();
    const instance = createAmbientBar(root, { items, mode: 'tabs', onChange });
    instance.items[1]!.click();
    expect(onChange).not.toHaveBeenCalled();
    instance.items[0]!.focus();
    instance.items[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(instance.value).toBe('Tres');
    instance.destroy();
  });
});

describe('ambient-bar: keyboard', () => {
  const key = (name: string) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

  test('tabs: one tab stop, and the selection follows the arrows, Home and End', () => {
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, mode: 'tabs' });
    const stops = () => instance.items.map((element) => element.getAttribute('tabindex'));
    expect(stops()).toEqual(['0', '-1', '-1', '-1']);
    instance.items[0]!.focus();
    key('ArrowRight');
    expect(instance.value).toBe('clips');
    expect(document.activeElement).toBe(instance.items[1]);
    expect(stops()).toEqual(['-1', '0', '-1', '-1']);
    key('End');
    expect(instance.value).toBe('perfil');
    key('ArrowRight');
    expect(instance.value).toBe('inicio');
    key('End');
    key('Home');
    expect(instance.value).toBe('inicio');
    instance.destroy();
  });

  test('nav: the arrows move focus only, and leaving puts the tab stop back on the chosen link', () => {
    const root = hostOf();
    const outside = document.createElement('button');
    document.body.append(outside);
    const items = ITEMS.map((item) => ({ ...item, href: `#${item.value}` }));
    const instance = createAmbientBar(root, { items });
    instance.items[0]!.focus();
    key('ArrowRight');
    expect(document.activeElement).toBe(instance.items[1]);
    expect(instance.value).toBe('inicio');
    expect(instance.items[1]!.getAttribute('tabindex')).toBe('0');
    outside.focus();
    expect(instance.items[0]!.getAttribute('tabindex')).toBe('0');
    expect(instance.items[1]!.getAttribute('tabindex')).toBe('-1');
    instance.destroy();
  });
});

describe('ambient-bar: drag', () => {
  const setup = (options = {}) => {
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, ...options });
    layOut(instance.items);
    instance.refresh();
    return { root, instance, pill: root.querySelector<HTMLElement>('[data-mk-ambient-pill]')! };
  };

  test('the pill follows at once, the selection waits for the release', () => {
    media.reduced = true;
    const onChange = vi.fn();
    const { root, instance, pill } = setup({ onChange });
    fire(instance.items[0]!, 'pointerdown', 50);
    fire(window, 'pointermove', 80);
    expect(root.hasAttribute('data-mk-dragging')).toBe(true);
    fire(window, 'pointermove', 170);
    // Taken 30 px right of its centre, and it keeps that grip: 170 - 30 - 50.
    expect(pill.style.transform).toContain('90px');
    expect(instance.items[1]!.hasAttribute('data-mk-near')).toBe(true);
    expect(instance.value).toBe('inicio');
    expect(onChange).not.toHaveBeenCalled();
    fire(window, 'pointerup', 170);
    expect(instance.value).toBe('clips');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(root.hasAttribute('data-mk-dragging')).toBe(false);
    expect(instance.items[1]!.hasAttribute('data-mk-near')).toBe(false);
    instance.destroy();
  });

  test("the browser's own click after a drag chooses nothing", () => {
    media.reduced = true;
    const onChange = vi.fn();
    const { instance } = setup({ onChange });
    fire(instance.items[0]!, 'pointerdown', 50);
    fire(window, 'pointermove', 80);
    fire(window, 'pointermove', 370);
    fire(window, 'pointerup', 370);
    expect(instance.value).toBe('perfil');
    instance.items[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(instance.value).toBe('perfil');
    expect(onChange).toHaveBeenCalledTimes(1);
    instance.destroy();
  });

  test('a cancelled drag goes back and chooses nothing', () => {
    media.reduced = true;
    const onChange = vi.fn();
    const { root, instance, pill } = setup({ onChange });
    fire(instance.items[0]!, 'pointerdown', 50);
    fire(window, 'pointermove', 80);
    fire(window, 'pointermove', 270);
    fire(window, 'pointercancel', 270);
    expect(instance.value).toBe('inicio');
    expect(onChange).not.toHaveBeenCalled();
    expect(pill.style.transform).toContain('(0px');
    expect(root.hasAttribute('data-mk-dragging')).toBe(false);
    instance.destroy();
  });

  test('a press without movement leaves the click to the browser', () => {
    media.reduced = true;
    const { root, instance } = setup();
    fire(instance.items[2]!, 'pointerdown', 250);
    fire(window, 'pointermove', 252);
    fire(window, 'pointerup', 252);
    expect(root.hasAttribute('data-mk-dragging')).toBe(false);
    expect(instance.value).toBe('inicio');
    instance.items[2]!.click();
    expect(instance.value).toBe('buscar');
    instance.destroy();
  });

  test('a vertical movement is not a drag', () => {
    media.reduced = true;
    const { root, instance } = setup();
    fire(instance.items[0]!, 'pointerdown', 50, 0);
    fire(window, 'pointermove', 54, 40);
    expect(root.hasAttribute('data-mk-dragging')).toBe(false);
    fire(window, 'pointerup', 54, 40);
    instance.destroy();
  });

  test('does not land on a disabled tab', () => {
    media.reduced = true;
    const root = hostOf();
    const instance = createAmbientBar(root, { items: [{ label: 'Uno' }, { label: 'Dos', disabled: true }, { label: 'Tres' }] });
    layOut(instance.items);
    instance.refresh();
    fire(instance.items[0]!, 'pointerdown', 50);
    fire(window, 'pointermove', 80);
    fire(window, 'pointermove', 150);
    fire(window, 'pointerup', 150);
    expect(instance.value).not.toBe('Dos');
    instance.destroy();
  });

  test('destroying mid-drag lets go of everything', () => {
    media.reduced = true;
    const { root, instance } = setup();
    fire(instance.items[0]!, 'pointerdown', 50);
    fire(window, 'pointermove', 80);
    instance.destroy();
    expect(root.hasAttribute('data-mk-dragging')).toBe(false);
    expect(() => fire(window, 'pointermove', 200)).not.toThrow();
    expect(() => fire(window, 'pointerup', 200)).not.toThrow();
  });
});

describe('ambient-bar: badges', () => {
  test('setBadge writes the figure, and 0 removes the badge', () => {
    media.reduced = true;
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS });
    const badge = () => instance.items[1]!.querySelector('[data-mk-ambient-badge]');
    expect(badge()!.textContent).toBe('3');
    instance.setBadge('clips', 12);
    expect(badge()!.textContent).toBe('12');
    instance.setBadge('clips', 0);
    expect(badge()).toBeNull();
    instance.setBadge('inicio', true);
    expect(instance.items[0]!.querySelector('[data-mk-ambient-badge]')!.hasAttribute('data-mk-dot')).toBe(true);
    instance.destroy();
    expect(root.querySelector('[data-mk-ambient-badge]')).toBeNull();
  });

  test('the new figure is available at once to assistive tech while it rolls', () => {
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false });
    instance.setBadge('clips', 4);
    expect(instance.items[1]!.querySelector('.mk-sr-only')!.textContent).toBe('4');
    instance.destroy();
  });
});

describe('ambient-bar: source', () => {
  /** Eight by three pixels: red on the left half, blue on the right. */
  const frame = () => {
    const data = new Uint8ClampedArray(8 * 3 * 4);
    for (let i = 0; i < 8 * 3; i++) {
      const left = i % 8 < 4;
      data.set([left ? 200 : 0, 0, left ? 0 : 200, 255], i * 4);
    }
    return data;
  };
  const stub = (getImageData: () => { data: Uint8ClampedArray }) => {
    const context = { clearRect: vi.fn(), drawImage: vi.fn(), getImageData: vi.fn(getImageData), imageSmoothingQuality: 'low' };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as RenderingContext);
    return context;
  };
  const canvasSource = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 50;
    return canvas;
  };

  beforeEach(() => vi.useFakeTimers());

  test('readColumns averages each column, and a blank frame gives nothing', () => {
    const colors = readColumns(frame());
    expect(colors).toHaveLength(4);
    expect(colors![0]).toBe(colors![1]);
    expect(colors![0]).not.toBe(colors![3]);
    expect(readColumns(new Uint8ClampedArray(8 * 3 * 4))).toBeNull();
  });

  test('a source drives --mk-ambient-1..4 and lights the bar', () => {
    stub(() => ({ data: frame() }));
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: canvasSource() });
    expect(root.hasAttribute('data-mk-ambient-lit')).toBe(true);
    expect(root.style.getPropertyValue('--mk-ambient-1')).toMatch(/^rgb/);
    expect(root.style.getPropertyValue('--mk-ambient-1')).not.toBe(root.style.getPropertyValue('--mk-ambient-4'));
    instance.destroy();
    expect(root.style.getPropertyValue('--mk-ambient-1')).toBe('');
    expect(root.hasAttribute('data-mk-ambient-lit')).toBe(false);
  });

  test('a selector works, and a tainted source falls back silently and stops trying', () => {
    const context = stub(() => {
      throw new DOMException('tainted', 'SecurityError');
    });
    const warn = vi.spyOn(console, 'warn');
    const canvas = canvasSource();
    canvas.id = 'pantalla';
    document.body.append(canvas);
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: '#pantalla' });
    expect(context.drawImage).toHaveBeenCalledTimes(1);
    expect(root.hasAttribute('data-mk-ambient-lit')).toBe(false);
    expect(root.style.getPropertyValue('--mk-ambient-1')).toBe('');
    vi.advanceTimersByTime(3000);
    expect(context.drawImage).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
    instance.destroy();
  });

  test('a canvas is read at the sample rate, and never after destroy', () => {
    const context = stub(() => ({ data: frame() }));
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: canvasSource(), sampleRate: 2 });
    const start = context.drawImage.mock.calls.length;
    vi.advanceTimersByTime(2000);
    expect(context.drawImage.mock.calls.length - start).toBe(4);
    instance.destroy();
    const end = context.drawImage.mock.calls.length;
    vi.advanceTimersByTime(2000);
    instance.sample();
    expect(context.drawImage.mock.calls.length).toBe(end);
  });

  test('nothing is read while the bar is hidden in a closed panel', () => {
    const context = stub(() => ({ data: frame() }));
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: canvasSource(), sampleRate: 2 });
    const start = context.drawImage.mock.calls.length;
    (root as HTMLElement & { checkVisibility(): boolean }).checkVisibility = () => false;
    vi.advanceTimersByTime(2000);
    expect(context.drawImage.mock.calls.length).toBe(start);
    instance.destroy();
  });

  test('sampling stops while the bar is off screen and resumes when it returns', () => {
    const context = stub(() => ({ data: frame() }));
    let report: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          report = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: canvasSource(), sampleRate: 2 });
    const seen = (isIntersecting: boolean) => report([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
    seen(false);
    const start = context.drawImage.mock.calls.length;
    vi.advanceTimersByTime(2000);
    expect(context.drawImage.mock.calls.length).toBe(start);
    seen(true);
    vi.advanceTimersByTime(1000);
    expect(context.drawImage.mock.calls.length).toBe(start + 2);
    instance.destroy();
    vi.unstubAllGlobals();
  });

  test('an image is read when it loads, not on a timer', () => {
    const context = stub(() => ({ data: frame() }));
    const image = document.createElement('img');
    Object.defineProperty(image, 'complete', { configurable: true, value: false });
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: image });
    expect(context.drawImage).not.toHaveBeenCalled();
    Object.defineProperty(image, 'complete', { configurable: true, value: true });
    Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 10 });
    image.dispatchEvent(new Event('load'));
    expect(context.drawImage).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(context.drawImage).toHaveBeenCalledTimes(1);
    instance.destroy();
  });

  test('setSource(null) turns the glow off', () => {
    stub(() => ({ data: frame() }));
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, source: canvasSource() });
    instance.setSource(null);
    expect(root.hasAttribute('data-mk-ambient-lit')).toBe(false);
    expect(root.style.getPropertyValue('--mk-ambient-2')).toBe('');
    instance.destroy();
  });
});

describe('ambient-bar: hideOnScroll', () => {
  const scroller = () => {
    const element = document.createElement('div');
    document.body.append(element);
    return element;
  };
  const scrollTo = (element: HTMLElement, top: number) => {
    element.scrollTop = top;
    element.dispatchEvent(new Event('scroll'));
  };

  test('slides away scrolling down, comes back scrolling up (reduced: instantly)', () => {
    media.reduced = true;
    const root = hostOf();
    const area = scroller();
    const instance = createAmbientBar(root, { items: ITEMS, hideOnScroll: true, scroller: area });
    scrollTo(area, 10);
    scrollTo(area, 60);
    expect(root.hasAttribute('data-mk-hidden')).toBe(true);
    expect(parseFloat(root.style.getPropertyValue('--mk-ambient-bar-shift'))).toBeGreaterThan(0);
    scrollTo(area, 20);
    expect(root.hasAttribute('data-mk-hidden')).toBe(false);
    expect(parseFloat(root.style.getPropertyValue('--mk-ambient-bar-shift'))).toBe(0);
    instance.destroy();
    expect(root.style.getPropertyValue('--mk-ambient-bar-shift')).toBe('');
  });

  test('off by default', () => {
    media.reduced = true;
    const root = hostOf();
    const area = scroller();
    const instance = createAmbientBar(root, { items: ITEMS, scroller: area });
    scrollTo(area, 10);
    scrollTo(area, 200);
    expect(root.hasAttribute('data-mk-hidden')).toBe(false);
    instance.destroy();
  });

  test('watches a scroller nested in the given element, and stops on destroy', () => {
    media.reduced = true;
    const root = hostOf();
    const area = scroller();
    const inner = document.createElement('div');
    area.append(inner);
    const instance = createAmbientBar(root, { items: ITEMS, hideOnScroll: true, scroller: area });
    scrollTo(inner, 10);
    scrollTo(inner, 60);
    expect(root.hasAttribute('data-mk-hidden')).toBe(true);
    instance.destroy();
    scrollTo(inner, 0);
    scrollTo(inner, 300);
    expect(root.hasAttribute('data-mk-hidden')).toBe(false);
  });

  test('focus inside brings it back', () => {
    media.reduced = true;
    const root = hostOf();
    const area = scroller();
    const instance = createAmbientBar(root, { items: ITEMS, hideOnScroll: true, scroller: area });
    scrollTo(area, 10);
    scrollTo(area, 60);
    instance.items[0]!.focus();
    expect(root.hasAttribute('data-mk-hidden')).toBe(false);
    instance.destroy();
  });

  test('a hidden panel ignores the scrolling', () => {
    media.reduced = true;
    const root = hostOf();
    const area = scroller();
    (root as HTMLElement & { checkVisibility(): boolean }).checkVisibility = () => false;
    const instance = createAmbientBar(root, { items: ITEMS, hideOnScroll: true, scroller: area });
    scrollTo(area, 10);
    scrollTo(area, 60);
    expect(root.hasAttribute('data-mk-hidden')).toBe(false);
    instance.destroy();
  });
});

describe('ambient-bar: options and cleanup', () => {
  test('numbers and colours become custom properties', () => {
    const root = hostOf();
    const instance = createAmbientBar(root, { items: ITEMS, entrance: false, rim: 3, blur: 8, intensity: 0.5, pillColor: 'red', position: 'static' });
    expect(root.style.getPropertyValue('--mk-ambient-bar-rim')).toBe('3px');
    expect(root.style.getPropertyValue('--mk-ambient-bar-blur')).toBe('8px');
    expect(root.style.getPropertyValue('--mk-ambient-bar-intensity')).toBe('0.5');
    expect(root.style.getPropertyValue('--mk-ambient-bar-pill')).toBe('red');
    expect(root.dataset.mkPosition).toBe('static');
    instance.destroy();
    expect(root.hasAttribute('style')).toBe(false);
    expect(root.hasAttribute('data-mk-position')).toBe(false);
  });

  test('an icon can be inline SVG', () => {
    const root = hostOf();
    const instance = createAmbientBar(root, { items: [{ label: 'Uno', icon: '<svg viewBox="0 0 24 24"></svg>' }] });
    expect(instance.items[0]!.querySelector('[data-mk-ambient-icon] svg')).not.toBeNull();
    instance.destroy();
  });

  test('without tabs or without a root it warns and stays inert', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(createAmbientBar(null).items).toEqual([]);
    const root = hostOf();
    const instance = createAmbientBar(root);
    expect(root.hasAttribute('data-mk-ready')).toBe(false);
    expect(root.outerHTML).toBe('<nav class="mk-ambient-bar"></nav>');
    expect(() => instance.select('x')).not.toThrow();
    instance.destroy();
    warn.mockRestore();
  });

  for (const reduced of [false, true]) {
    const label = reduced ? ' (reduced)' : '';
    test(`destroy() leaves built tabs out of the DOM${label}`, () => {
      media.reduced = reduced;
      const root = hostOf();
      const before = root.outerHTML;
      const instance = createAmbientBar(root, { items: ITEMS });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      expect(root.querySelector('[data-mk-ambient-rim]')).not.toBeNull();
      instance.items[1]!.click();
      instance.destroy();
      instance.destroy();
      expect(clean(root.outerHTML)).toBe(before);
    });

    test(`destroy() leaves the markup as it was${label}`, () => {
      media.reduced = reduced;
      const root = hostOf(`<nav class="mk-ambient-bar" aria-label="Menú"><a href="#a" data-value="a"><span class="mk-icon" aria-hidden="true">home</span><span>Uno</span></a><a href="#b" data-badge="2"><span class="mk-icon" aria-hidden="true">search</span><span>Dos</span></a></nav>`);
      const before = root.outerHTML;
      const instance = createAmbientBar(root);
      instance.items[1]!.click();
      instance.destroy();
      expect(clean(root.outerHTML)).toBe(before);
    });
  }
});

describe('AmbientBar (React)', () => {
  test('renders on the server, with and without items', async () => {
    const { createElement } = await import('react');
    const { renderToString } = await import('react-dom/server');
    const { AmbientBar } = await import('../../src/components/ambient-bar/react');
    const Untyped = AmbientBar as unknown as (props: Record<string, unknown>) => ReturnType<typeof AmbientBar>;
    expect(() => renderToString(createElement(Untyped, {}))).not.toThrow();
    const html = renderToString(createElement(AmbientBar, { items: ITEMS, mode: 'tabs', defaultValue: 'clips' }));
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('data-mk-position="absolute"');
  });
});
