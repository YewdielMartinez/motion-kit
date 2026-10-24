import { afterEach, describe, expect, test, vi } from 'vitest';
import { createStudioDock } from '../src/components/studio-dock/engine';
import { createEditorialReveal } from '../src/recipes/editorial-reveal/create-editorial-reveal';
import { gsap } from '../src/core/gsap';
import { media } from './setup';
import { mount, clean } from './helpers';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; media.reduced = false; });

const markup = `<div class="mk-studio-dock" style="color: red"><div class="mk-studio-dock__bar"><button data-mk-studio-toggle>Menu</button></div>
<section data-mk-studio-panel><div data-mk-studio-view="menu"><a href="#work">Work</a><button data-mk-studio-slide>Contact</button>
<div data-mk-studio-pages><div data-mk-studio-page><a href="#one">One</a></div><div data-mk-studio-page><a href="#two">Two</a></div><button data-mk-studio-page-to="0">1</button><button data-mk-studio-page-to="1">2</button></div></div>
<div data-mk-studio-view="contact"><label>Name<input></label><button data-mk-studio-to="menu">Back</button></div></section></div>`;

describe('studio-dock', () => {
  test('caps the sheet to the room above the bar, opens below when above is too tight, and restores styles', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const original = root.outerHTML;
    const rect = (top: number) => vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ top, bottom: top + 64, left: 0, right: 343, width: 343, height: 64, x: 0, y: top, toJSON() {} } as DOMRect);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900);
    const dock = createStudioDock(root);
    rect(700);
    dock.open();
    expect(root.hasAttribute('data-mk-studio-below')).toBe(false);
    expect(root.style.getPropertyValue('--mk-studio-dock-space')).toBe(`${700 + 64 - 76 - 12}px`);
    rect(500);
    document.dispatchEvent(new Event('scroll'));
    expect(root.style.getPropertyValue('--mk-studio-dock-space')).toBe(`${500 + 64 - 76 - 12}px`);
    dock.close();
    rect(80);
    dock.open();
    expect(root.hasAttribute('data-mk-studio-below')).toBe(true);
    expect(root.style.getPropertyValue('--mk-studio-dock-space')).toBe(`${900 - 80 - 76 - 12}px`);
    dock.destroy();
    expect(clean(root.outerHTML)).toBe(clean(original));
  });

  test('opens with accurate ARIA, contains Tab, switches pages and returns focus with Escape', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const original = root.outerHTML;
    const dock = createStudioDock(root);
    const toggle = root.querySelector<HTMLButtonElement>('[data-mk-studio-toggle]')!;
    const panel = root.querySelector<HTMLElement>('[data-mk-studio-panel]')!;
    toggle.focus(); toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    expect(document.activeElement).toBe(root.querySelector('a'));
    toggle.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    toggle.dispatchEvent(tab);
    // The toggle precedes the panel in the DOM: forward Tab is a normal interior move.
    expect(tab.defaultPrevented).toBe(false);
    const lastPanelControl = root.querySelector<HTMLButtonElement>('[data-mk-studio-page-to="1"]')!;
    lastPanelControl.focus();
    const boundaryTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    lastPanelControl.dispatchEvent(boundaryTab);
    expect(boundaryTab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(toggle);
    const reverseTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
    toggle.dispatchEvent(reverseTab);
    expect(reverseTab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(lastPanelControl);
    const firstPage = root.querySelector<HTMLElement>('[data-mk-studio-page]')!;
    firstPage.querySelector('a')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(dock.state.page).toBe(1);
    expect(firstPage.hidden).toBe(true);
    expect(document.activeElement).toBe(root.querySelector('[data-mk-studio-page-to="1"]'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);
    dock.destroy(); dock.destroy();
    expect(clean(root.outerHTML)).toBe(clean(original));
    toggle.click(); expect(dock.state.open).toBe(false);
  });

  test('contact has a native button equivalent, outside closes, clocks stop and null is SSR safe', () => {
    vi.useFakeTimers(); media.reduced = true;
    const intervals = vi.spyOn(globalThis, 'setInterval');
    const clear = vi.spyOn(globalThis, 'clearInterval');
    const root = mount(markup).firstElementChild as HTMLElement;
    const clock = document.createElement('time'); clock.dataset.mkStudioTimezone = 'America/Mazatlan'; clock.textContent = 'original'; root.append(clock);
    const dock = createStudioDock(root);
    dock.open(); root.querySelector<HTMLButtonElement>('[data-mk-studio-slide]')!.click();
    expect(dock.state.view).toBe('contact');
    expect(document.activeElement).toBe(root.querySelector('input'));
    const outside = document.createElement('button'); document.body.append(outside);
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(dock.state.open).toBe(false);
    dock.open(); dock.close();
    expect(document.activeElement).toBe(root.querySelector('[data-mk-studio-toggle]'));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    dock.destroy(); expect(clock.textContent).toBe('original');
    const clockTimer = intervals.mock.calls.findIndex(call => call[1] === 60_000);
    expect(clockTimer).toBeGreaterThanOrEqual(0);
    expect(clear).toHaveBeenCalledWith(intervals.mock.results[clockTimer]!.value);
    createStudioDock(null).open(); createStudioDock(null).destroy();
  });

  test('destroy interrupts a reveal and restores caller styles and initially visible markup', () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const original = root.outerHTML;
    const dock = createStudioDock(root);
    dock.open(); dock.close(); dock.open('contact');
    dock.destroy();
    expect(clean(root.outerHTML)).toBe(clean(original));
    expect(gsap.getTweensOf(root.querySelector('[data-mk-studio-panel]')).length).toBe(0);
  });

  test('partial contact drags reset without an accidental click; reaching the threshold opens contact', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const slide = root.querySelector<HTMLButtonElement>('[data-mk-studio-slide]')!;
    Object.defineProperty(slide.parentElement, 'clientWidth', { value: 300 });
    Object.defineProperty(slide, 'offsetWidth', { value: 60 });
    const pointer = (target: EventTarget, type: string, x: number) => target.dispatchEvent(new MouseEvent(type, { clientX: x, button: 0, bubbles: true }));
    const dock = createStudioDock(root); dock.open();
    pointer(slide, 'pointerdown', 40); pointer(document, 'pointermove', 100); pointer(document, 'pointerup', 100); slide.click();
    expect(dock.state.view).toBe('menu');
    expect(slide.style.getPropertyValue('--mk-studio-drag')).toBe('');
    pointer(slide, 'pointerdown', 40); pointer(document, 'pointermove', 250); pointer(document, 'pointerup', 250); slide.click();
    expect(dock.state.view).toBe('contact');
    dock.destroy();
  });

  test('focus boundaries follow authored order when the toggle comes after the panel', () => {
    media.reduced = true;
    const root = mount(markup).firstElementChild as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('[data-mk-studio-toggle]')!;
    root.append(toggle);
    const dock = createStudioDock(root); dock.open();
    const first = root.querySelector<HTMLAnchorElement>('a')!;
    first.focus();
    const reverse = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
    first.dispatchEvent(reverse);
    expect(reverse.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(toggle);
    const forward = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    toggle.dispatchEvent(forward);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    dock.destroy();
  });
});

describe('editorial-reveal', () => {
  test('reduced motion keeps the title whole, contact readable and cleanup exact after pointer/focus activity', () => {
    media.reduced = true;
    const root = mount(`<section style="color: navy" class="mk-editorial-reveal"><h1 data-mk-editorial-title>Made with care</h1><div data-mk-editorial-group><label data-mk-cascade="rise" style="opacity: .7">Email<input></label></div><a href="#a" data-mk-editorial-card><span data-mk-editorial-card-image style="transform: rotate(2deg)">Art</span></a><button data-mk-editorial-button><span data-mk-editorial-button-content>Read</span></button><span data-mk-editorial-cursor>Read</span></section>`).firstElementChild as HTMLElement;
    const original = root.outerHTML;
    const recipe = createEditorialReveal(root, { trigger: 'manual' });
    expect(root.querySelector('h1')!.innerHTML).toBe('Made with care');
    const card = root.querySelector<HTMLAnchorElement>('a')!;
    card.focus(); card.dispatchEvent(new Event('pointerenter'));
    expect(card.hasAttribute('data-mk-editorial-active')).toBe(true);
    expect(root.querySelector<HTMLElement>('[data-mk-editorial-cursor]')!.hidden).toBe(true);
    recipe.play(); recipe.reset(); recipe.destroy(); recipe.destroy();
    expect(clean(root.outerHTML)).toBe(clean(original));
    card.dispatchEvent(new Event('pointerenter'));
    expect(card.hasAttribute('data-mk-editorial-active')).toBe(false);
  });

  test('multiple editorial roots watch only their own contrast sections and destroy all owned effects', () => {
    media.reduced = true;
    const make = () => mount('<section><header data-mk-editorial-header data-mk-on="initial">Brand</header><div data-mk-tone="dark"><h2 data-mk-editorial-title>Story</h2></div></section>').firstElementChild as HTMLElement;
    const one = make(), two = make();
    const beforeOne = one.outerHTML, beforeTwo = two.outerHTML;
    const a = createEditorialReveal(one), b = createEditorialReveal(two);
    expect(one.querySelector('[data-mk-editorial-scope]')!.getAttribute('data-mk-editorial-scope')).not.toBe(two.querySelector('[data-mk-editorial-scope]')!.getAttribute('data-mk-editorial-scope'));
    a.destroy(); b.destroy();
    expect(clean(one.outerHTML)).toBe(clean(beforeOne)); expect(clean(two.outerHTML)).toBe(clean(beforeTwo));
    createEditorialReveal(null).destroy();
  });
});
