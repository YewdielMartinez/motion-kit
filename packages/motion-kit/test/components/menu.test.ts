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
