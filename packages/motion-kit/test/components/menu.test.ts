import { afterEach, describe, expect, test, vi } from 'vitest';
import { clean, cleanLoose, mount } from '../helpers';
import { media } from '../setup';
import { createMenu } from '../../src';
import { defineElements } from '../../src/elements';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const markup = `<button id="opener" data-mk-open="opciones">⋮</button>
<dialog class="mk-dialog mk-menu" id="opciones">
  <button data-mk-item data-mk-value="a">Apariencia</button>
  <button data-mk-item data-mk-value="b">Ajustes</button>
  <div data-mk-item>Salir</div>
</dialog>`;

describe('menu engine', () => {
  test('roles, focus on the first option and keyboard movement', () => {
    media.reduced = true;
    const host = mount(markup);
    const dialog = host.querySelector('dialog')!;
    const menu = createMenu(dialog);
    expect(dialog.getAttribute('role')).toBe('menu');
    expect(dialog.getAttribute('data-mk-backdrop')).toBe('none');
    host.querySelector<HTMLElement>('#opener')!.click();
    expect(menu.isOpen).toBe(true);
    const items = menu.items;
    expect(items.map((item) => item.getAttribute('role'))).toEqual(['menuitem', 'menuitem', 'menuitem']);
    expect(document.activeElement).toBe(items[0]);
    const key = (name: string) => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    key('ArrowDown');
    expect(document.activeElement).toBe(items[1]);
    key('End');
    expect(document.activeElement).toBe(items[2]);
    key('ArrowDown');
    expect(document.activeElement).toBe(items[0]);
    key('ArrowUp');
    expect(document.activeElement).toBe(items[2]);
    menu.destroy();
  });

  test('choosing emits mk:select and closes; closeOnSelect false keeps it open', () => {
    media.reduced = true;
    const host = mount(markup);
    const dialog = host.querySelector('dialog')!;
    const onSelect = vi.fn();
    const chosen = vi.fn();
    dialog.addEventListener('mk:select', (event) => chosen((event as CustomEvent).detail.value));
    const menu = createMenu(dialog, { onSelect });
    menu.open();
    menu.items[1]!.click();
    expect(chosen).toHaveBeenCalledWith('b');
    expect(onSelect).toHaveBeenCalledWith('b', menu.items[1]);
    expect(menu.isOpen).toBe(false);
    menu.open();
    menu.items[2]!.focus();
    menu.items[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(chosen).toHaveBeenLastCalledWith('Salir');
    menu.destroy();
    const keep = createMenu(dialog, { closeOnSelect: false });
    keep.open();
    keep.items[0]!.click();
    expect(keep.isOpen).toBe(true);
    keep.destroy();
  });

  for (const reduced of [true, false]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const host = mount(markup);
      const normalize = reduced ? clean : cleanLoose;
      const before = normalize(host.innerHTML);
      const menu = createMenu(host.querySelector('dialog'));
      menu.open(host.querySelector<HTMLElement>('#opener'));
      menu.destroy();
      expect(normalize(host.innerHTML)).toBe(before);
    });
  }
});

describe('<mk-menu>', () => {
  test('wraps its options in the menu dialog and gives them back', () => {
    media.reduced = true;
    defineElements(['mk-menu']);
    const host = mount('<button data-mk-open="m">o</button><mk-menu id="m" label="Opciones"><button data-mk-item>Uno</button></mk-menu>');
    const element = host.querySelector('mk-menu') as HTMLElement & { isOpen: boolean };
    const dialog = element.querySelector('dialog')!;
    expect(dialog.className).toBe('mk-dialog mk-menu');
    expect(dialog.getAttribute('aria-label')).toBe('Opciones');
    host.querySelector('button')!.click();
    expect(element.isOpen).toBe(true);
    element.remove();
    expect(element.innerHTML).toBe('<button data-mk-item="">Uno</button>');
  });
});

describe('menu placement', () => {
  const rect = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON() {} }) as DOMRect;

  test('clamps to the visible viewport (without the scrollbar) with an 8 px margin, after measuring its options', () => {
    media.reduced = true;
    const callbacks: ResizeObserverCallback[] = [];
    const Observer = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1009);
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(768);
      const host = mount(markup);
      const opener = host.querySelector<HTMLElement>('#opener')!;
      const dialog = host.querySelector('dialog')!;
      vi.spyOn(opener, 'getBoundingClientRect').mockReturnValue(rect(960, 40, 40, 40));
      const size = vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 120, 100));
      const menu = createMenu(dialog);
      opener.click();
      expect(dialog.style.left).toBe(`${1009 - 8 - 120}px`);
      // Its options arrive (or change): measured again and kept inside.
      size.mockReturnValue(rect(0, 0, 260, 200));
      for (const callback of callbacks) callback([], {} as ResizeObserver);
      expect(dialog.style.left).toBe(`${1009 - 8 - 260}px`);
      expect(dialog.style.top).toBe('88px');
      menu.destroy();
      expect(dialog.style.left).toBe('');
    } finally {
      globalThis.ResizeObserver = Observer;
      vi.restoreAllMocks();
    }
  });

  test('placement bottom-end lines it up with the button\'s right edge and flips above near the bottom', () => {
    media.reduced = true;
    const host = mount(markup);
    const opener = host.querySelector<HTMLElement>('#opener')!;
    const dialog = host.querySelector('dialog')!;
    vi.spyOn(opener, 'getBoundingClientRect').mockReturnValue(rect(500, 700, 40, 40));
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 220, 150));
    const menu = createMenu(dialog, { placement: 'bottom-end' });
    opener.click();
    expect(dialog.getAttribute('data-mk-side')).toBe('top');
    expect(dialog.style.left).toBe(`${540 - 220}px`);
    expect(dialog.style.top).toBe(`${700 - 8 - 150}px`);
    menu.destroy();
    vi.restoreAllMocks();
  });
});

describe('menu opened by code', () => {
  const press = (element: Element) => element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  const originOf = (dialog: HTMLElement) => {
    let origin: unknown;
    dialog.addEventListener('mk:open', (event) => (origin = (event as CustomEvent).detail.origin));
    return () => origin;
  };

  test('grows from the control just pressed, also when the tap did not focus it (iOS)', () => {
    media.reduced = true;
    const host = mount(`<input id="field"><button id="options">Opciones</button>${markup.replace(/<button id="opener"[^>]*>⋮<\/button>/, '')}`);
    const dialog = host.querySelector<HTMLElement>('dialog')!;
    const origin = originOf(dialog);
    const menu = createMenu(dialog, { triggers: false });
    host.querySelector<HTMLElement>('#field')!.focus();
    press(host.querySelector('#options')!);
    menu.open();
    expect(origin()).toBe(host.querySelector('#options'));
    menu.destroy();
  });

  test('a panel opened from an option of a closed menu grows from that menu’s opener', () => {
    media.reduced = true;
    const host = mount(`<button id="options">Opciones</button>
      <dialog class="mk-dialog mk-menu" id="first"><button data-mk-item data-mk-value="look">Apariencia</button></dialog>
      <dialog class="mk-dialog mk-menu" id="second"><div><button class="mk-swatch" aria-pressed="false">A</button><button class="mk-swatch" aria-pressed="true">B</button></div></dialog>`);
    const options = host.querySelector<HTMLElement>('#options')!;
    const first = createMenu(host.querySelector<HTMLElement>('#first'), { triggers: false });
    const secondDialog = host.querySelector<HTMLElement>('#second')!;
    const origin = originOf(secondDialog);
    const second = createMenu(secondDialog, { triggers: false });
    press(options);
    first.open();
    const look = first.items[0]!;
    press(look);
    look.click();
    expect(first.isOpen).toBe(false);
    (document.activeElement as HTMLElement | null)?.blur();
    second.open();
    expect(origin()).toBe(options);
    // No options in it: the focus starts on the chosen swatch.
    expect(document.activeElement).toBe(secondDialog.querySelector('[aria-pressed="true"]'));
    first.destroy();
    second.destroy();
  });

  test('a press older than a second is not used', () => {
    media.reduced = true;
    vi.useFakeTimers({ toFake: ['performance'] });
    try {
      const host = mount(`<button id="old">Viejo</button>${markup.replace(/<button id="opener"[^>]*>⋮<\/button>/, '')}`);
      const dialog = host.querySelector<HTMLElement>('dialog')!;
      const origin = originOf(dialog);
      const menu = createMenu(dialog, { triggers: false });
      press(host.querySelector('#old')!);
      vi.advanceTimersByTime(1500);
      menu.open();
      expect(origin()).toBe(null);
      menu.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
