import { afterEach, describe, expect, test, vi } from 'vitest';
import { createDockPill, createDragRuler, createInfiniteReel, createRepelBento, createRotator, createTicketMenu, gsap } from '../src';
import { autoInit } from '../src/auto';
import { mount } from './helpers';
import { media } from './setup';

const { ticks } = vi.hoisted(() => ({ ticks: new Set<(dt: number) => void>() }));
vi.mock('../src/core/loop', async (original) => ({
  ...await original<typeof import('../src/core/loop')>(),
  whileVisible: (_root: Element, tick: (dt: number) => void) => { ticks.add(tick); return () => ticks.delete(tick); },
}));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  media.reduced = false;
  document.body.innerHTML = '';
  ticks.clear();
});

const element = (html: string) => mount(html).firstElementChild as HTMLElement;
const pointer = (target: EventTarget, type: string, x: number) =>
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 50, button: 0 }));

describe('v0.8 collections', () => {
  test('ruler snaps, clamps, announces values, handles keyboard and restores its markup', () => {
    const root = element('<div class="mk-drag-ruler"><span>Original</span></div>');
    const original = root.outerHTML;
    const onChange = vi.fn();
    const ruler = createDragRuler(root, { min: 0, max: 10, step: 0.5, value: 3, onChange });
    expect(root.getAttribute('role')).toBe('slider');
    ruler.set(7.3);
    expect(ruler.value).toBe(7.5);
    expect(root.getAttribute('aria-valuenow')).toBe('7.5');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(ruler.value).toBe(10);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(ruler.value).toBe(9.5);
    pointer(root, 'pointerdown', 100);
    pointer(window, 'pointermove', 120);
    pointer(window, 'pointerup', 120);
    expect(ruler.value).toBeLessThan(9.5);
    expect(onChange).toHaveBeenCalled();
    ruler.destroy();
    ruler.set(1);
    expect(root.outerHTML).toBe(original);
  });

  test('rotator wraps, hides inactive items, pauses for focus and restores author attributes', () => {
    vi.useFakeTimers();
    const root = element('<div><p>Uno</p><p hidden>Dos</p><p>Tres</p></div>');
    const original = root.outerHTML;
    const rotator = createRotator(root, { interval: 100 });
    expect(root.children[1]!.hasAttribute('hidden')).toBe(true);
    rotator.previous();
    expect(rotator.index).toBe(2);
    rotator.next();
    expect(rotator.index).toBe(0);
    root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(400);
    expect(rotator.index).toBe(0);
    root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    vi.advanceTimersByTime(100);
    expect(rotator.index).toBe(1);
    rotator.destroy();
    expect(root.outerHTML).toBe(original);
    vi.advanceTimersByTime(500);
    expect(root.outerHTML).toBe(original);
  });

  test('dock pill follows clicks and keyboard and removes its generated indicator', () => {
    const root = element('<nav><button data-mk-dock-item>Uno</button><button data-mk-dock-item>Dos</button></nav>');
    const original = root.outerHTML;
    const items = [...root.querySelectorAll('button')];
    items.forEach((item, index) => Object.defineProperty(item, 'offsetLeft', { value: index * 100 }));
    const dock = createDockPill(root);
    items[1]!.click();
    expect(dock.index).toBe(1);
    expect(items[1]!.getAttribute('aria-current')).toBe('page');
    items[1]!.focus();
    items[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(dock.index).toBe(0);
    expect(document.activeElement).toBe(items[0]);
    dock.destroy();
    expect(root.outerHTML).toBe(original);
  });

  test('reel normalizes large moves, removes inaccessible clones and restores transforms', () => {
    const root = element('<div><div data-mk-reel-track><a id="one" href="#one">Uno</a><a href="#two">Dos</a></div></div>');
    const original = root.outerHTML;
    const track = root.firstElementChild as HTMLElement;
    Object.defineProperty(track, 'scrollWidth', { value: 400 });
    root.getBoundingClientRect = () => new DOMRect(0, 0, 600, 200);
    const reel = createInfiniteReel(root, { speed: 0 });
    reel.moveBy(950);
    expect(reel.position).toBe(150);
    expect(root.querySelectorAll('#one')).toHaveLength(1);
    expect(root.querySelector('[data-mk-reel-copy]')?.hasAttribute('inert')).toBe(true);
    reel.destroy();
    reel.moveBy(100);
    expect(root.outerHTML).toBe(original);
  });

  test('reduced motion keeps collections still and bento content visible', () => {
    vi.useFakeTimers();
    media.reduced = true;
    const root = element('<div><p>A</p><p>B</p></div>');
    const original = root.outerHTML;
    const rotator = createRotator(root, { interval: 100 });
    vi.advanceTimersByTime(1000);
    expect(rotator.index).toBe(0);
    rotator.next();
    expect(rotator.index).toBe(1);
    rotator.destroy();
    const bento = createRepelBento(root);
    pointer(root, 'pointermove', 100);
    expect(root.firstElementChild!.getAttribute('style')).toBeNull();
    bento.destroy();
    expect(root.outerHTML).toBe(original);
  });

  test('ticket menu uses the accessible menu engine and restores the dialog', () => {
    media.reduced = true;
    const root = element('<dialog aria-label="Secciones"><button data-mk-item>Inicio</button><button data-mk-item>Archivo</button></dialog>');
    const menu = createTicketMenu(root, { triggers: false });
    menu.open(null);
    expect(menu.isOpen).toBe(true);
    expect(root.hasAttribute('data-mk-ticket')).toBe(true);
    expect(root.getAttribute('role')).toBe('menu');
    expect(document.activeElement).toBe(menu.items[0]);
    menu.items[1]!.click();
    expect(menu.isOpen).toBe(false);
    menu.destroy();
    expect(root.hasAttribute('data-mk-ticket')).toBe(false);
  });

  test('autoInit wires collection options and cleans up generated controls', () => {
    const root = element('<section><div class="mk-drag-ruler" data-mk="drag-ruler" data-mk-min="2" data-mk-max="6" data-mk-value="4" aria-label="Años"></div><div data-mk="rotator" data-mk-autoplay="false"><p>A</p><p>B</p></div></section>');
    const original = root.outerHTML;
    const dispose = autoInit(root);
    expect(root.querySelector('[role="slider"]')?.getAttribute('aria-valuenow')).toBe('4');
    expect(root.querySelectorAll('[hidden]')).toHaveLength(1);
    dispose();
    expect(root.outerHTML).toBe(original);
  });

  test('wheel gives the reel inertia, pause stops it, cancel drops drag velocity, destroy stops its ticker', () => {
    const root = element('<div><div data-mk-reel-track><p>A</p><p>B</p></div></div>');
    Object.defineProperty(root.firstElementChild, 'scrollWidth', { value: 400 });
    const reel = createInfiniteReel(root);
    const wheel = new WheelEvent('wheel', { deltaY: 100, cancelable: true });
    root.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    ticks.forEach((tick) => tick(1));
    expect(reel.position).toBe(5);
    reel.pause();
    ticks.forEach((tick) => tick(1));
    expect(reel.position).toBe(5);
    reel.resume();
    pointer(root, 'pointerdown', 100);
    pointer(window, 'pointermove', 80);
    expect(reel.position).toBe(25);
    pointer(window, 'pointercancel', 80);
    ticks.forEach((tick) => tick(1));
    expect(reel.position).toBe(25);
    reel.destroy();
    expect(ticks.size).toBe(0);
  });

  test('bento repels the neighbour by min(5000/distance,30) and restores inline styles', () => {
    const root = element('<div><article style="color: red">A</article><article>B</article></div>');
    const original = root.outerHTML;
    root.children[0]!.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    root.children[1]!.getBoundingClientRect = () => new DOMRect(200, 0, 100, 100);
    const animate = vi.spyOn(gsap, 'to');
    const bento = createRepelBento(root, { breakpoint: 0 });
    root.children[0]!.dispatchEvent(new MouseEvent('pointerenter'));
    expect(animate).toHaveBeenCalledWith(root.children[1], expect.objectContaining({ x: 25, y: 0, scale: 1 }));
    bento.reset();
    expect(animate).toHaveBeenLastCalledWith(root.children[1], expect.objectContaining({ x: 0, y: 0, scale: 1 }));
    bento.destroy();
    expect(root.outerHTML).toBe(original);
  });
});
