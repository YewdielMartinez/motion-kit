import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createVirtualList } from '../../src/components/virtual-list/engine';
import { VirtualList } from '../../src/components/virtual-list/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html = '<div class="mk-virtual-list"></div>') => mount(html).firstElementChild as HTMLElement;
const ROWS = Array.from({ length: 10_000 }, (_, i) => ({ id: `r${i}`, label: `Fila ${i + 1}` }));
const rows = (root: Element) => [...root.querySelectorAll<HTMLElement>('[data-mk-vl-item]')];
/** jsdom has no layout: give the viewport a scroll position. */
const scrollTo = (root: Element, top: number) => {
  const viewport = root.querySelector<HTMLElement>('[data-mk-vl-viewport]')!;
  Object.defineProperty(viewport, 'scrollTop', { configurable: true, writable: true, value: top });
  return viewport;
};

describe('virtual list', () => {
  test('only the rows in view (and a few more) are in the page, placed and counted', () => {
    const root = host();
    createVirtualList(root, { items: ROWS, itemHeight: 48 });
    const drawn = rows(root);
    expect(drawn.length).toBe(16);
    expect(drawn[0]!.textContent).toBe('Fila 1');
    expect(drawn[3]!.style.top).toBe('144px');
    expect(drawn[3]!.style.height).toBe('48px');
    expect([drawn[3]!.getAttribute('role'), drawn[3]!.getAttribute('aria-posinset'), drawn[3]!.getAttribute('aria-setsize')]).toEqual(['listitem', '4', '10000']);
    expect(root.querySelector<HTMLElement>('[data-mk-vl-spacer]')!.style.height).toBe('480000px');
  });

  test('scrolling recycles the same elements for the rows that come', () => {
    const root = host();
    const list = createVirtualList(root, { items: ROWS, itemHeight: 48 });
    const before = new Set(rows(root));
    scrollTo(root, 48 * 5000);
    list.refresh();
    const after = rows(root);
    expect(after.length).toBe(22);
    expect(after.filter((row) => before.has(row)).length).toBe(16);
    expect(list.range).toEqual({ start: 4994, end: 5016 });
    expect(after.find((row) => row.dataset.index === '5000')!.textContent).toBe('Fila 5001');
  });

  test('scrollToIndex goes there and flashes the row; the authored list comes back on destroy', () => {
    const root = host('<div><ul><li>Uno</li><li>Dos</li></ul></div>');
    const before = root.outerHTML;
    const list = createVirtualList(root, { itemHeight: 40 });
    expect(list.items).toEqual(['Uno', 'Dos']);
    list.setItems(ROWS);
    list.scrollToIndex(7000, { align: 'start' });
    expect(root.querySelector<HTMLElement>('[data-mk-vl-viewport]')!.scrollTop).toBe(280_000);
    expect(rows(root).find((row) => row.dataset.index === '7000')!.hasAttribute('data-mk-vl-flash')).toBe(true);
    list.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('a viewport rendered by a framework is adopted and left as it was', () => {
    const root = host('<div><div data-mk-vl-viewport=""><div data-mk-vl-spacer=""></div></div></div>');
    const before = root.outerHTML;
    const onRange = vi.fn();
    const list = createVirtualList(root, { items: ROWS, itemHeight: 40, onRange });
    expect(onRange).toHaveBeenCalledWith({ start: 0, end: 16 });
    expect(list.container).toBe(root.querySelector('[data-mk-vl-spacer]'));
    expect(root.querySelector('[data-mk-vl-viewport]')!.getAttribute('role')).toBe('list');
    list.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('a listbox: click chooses, the keyboard moves the ring and chooses, Enter activates, typing jumps', () => {
    const root = host();
    const onSelect = vi.fn();
    const onActivate = vi.fn();
    createVirtualList(root, { items: ROWS.slice(0, 50), itemHeight: 48, selectable: true, onSelect, onActivate });
    const viewport = root.querySelector<HTMLElement>('[data-mk-vl-viewport]')!;
    expect(viewport.getAttribute('role')).toBe('listbox');
    rows(root)[2]!.click();
    expect(onSelect).toHaveBeenLastCalledWith(['r2'], [ROWS[2]]);
    expect(rows(root)[2]!.getAttribute('aria-selected')).toBe('true');
    expect(rows(root)[2]!.hasAttribute('data-mk-vl-just')).toBe(true);
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    expect(viewport.getAttribute('aria-activedescendant')).toBe(rows(root)[3]!.id);
    fireEvent.keyDown(viewport, { key: 'Enter' });
    expect(onSelect).toHaveBeenLastCalledWith(['r3'], [ROWS[3]]);
    expect(onActivate).toHaveBeenCalledWith(ROWS[3], 3);
    fireEvent.keyDown(viewport, { key: 'End' });
    expect(viewport.getAttribute('aria-activedescendant')).toBe(rows(root).find((row) => row.dataset.index === '49')!.id);
    fireEvent.keyDown(viewport, { key: 'Home' });
    fireEvent.keyDown(viewport, { key: 'F' });
    fireEvent.keyDown(viewport, { key: 'i' });
    expect(viewport.getAttribute('aria-activedescendant')).toBe(rows(root)[1]!.id);
  });

  test('several at once: clicks toggle, Shift takes a range', () => {
    const root = host();
    const list = createVirtualList(root, { items: ROWS.slice(0, 30), itemHeight: 48, selectable: 'multiple' });
    expect(root.querySelector('[data-mk-vl-viewport]')!.getAttribute('aria-multiselectable')).toBe('true');
    rows(root)[1]!.click();
    rows(root)[4]!.click();
    expect(list.selected).toEqual(['r1', 'r4']);
    rows(root)[4]!.click();
    expect(list.selected).toEqual(['r1']);
    rows(root)[6]!.click();
    fireEvent.click(rows(root)[8]!, { shiftKey: true });
    expect(list.selected).toEqual(['r1', 'r6', 'r7', 'r8']);
  });

  test('more at the end, then the end; an empty list says so', async () => {
    const root = host();
    const pages = [ROWS.slice(5, 10), []];
    const onEndReached = vi.fn(() => Promise.resolve(pages.shift() ?? []));
    const list = createVirtualList(root, { items: ROWS.slice(0, 5), itemHeight: 48, onEndReached });
    expect(root.querySelector('[data-mk-vl-foot]')!.textContent).toBe('Cargando…');
    await vi.waitFor(() => expect(list.items.length).toBe(10));
    await vi.waitFor(() => expect(root.querySelector('[data-mk-vl-foot]')!.textContent).toBe('No hay más elementos'));
    expect(onEndReached).toHaveBeenCalledTimes(2);
    // Emptied, it asks once more (a new start), then says it is empty.
    list.setItems([]);
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>('[data-mk-vl-empty]')!.hidden).toBe(false));
    expect(onEndReached).toHaveBeenCalledTimes(3);
  });

  test('React: rows drawn by React in the window; new items in place; selection from props', () => {
    const view = render(<VirtualList items={ROWS} itemHeight={48} selectable selected={['r1']} renderItem={(row) => <strong>{row.label}</strong>} />);
    const root = view.container.firstElementChild!;
    expect(rows(root).length).toBe(16);
    expect(rows(root)[0]!.querySelector('strong')!.textContent).toBe('Fila 1');
    expect(rows(root)[1]!.getAttribute('aria-selected')).toBe('true');
    expect(rows(root)[2]!.style.top).toBe('96px');
    view.rerender(<VirtualList items={ROWS.slice(100)} itemHeight={48} selectable selected={['r101']} renderItem={(row) => <strong>{row.label}</strong>} />);
    expect(rows(root)[0]!.textContent).toBe('Fila 101');
    expect(rows(root)[1]!.getAttribute('aria-selected')).toBe('true');
  });
});
