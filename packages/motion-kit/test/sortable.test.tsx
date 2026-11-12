import { useRef, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { mount } from './helpers';
import { media } from './setup';
import { createSortable, gsap, moveItem, type ReorderDetail } from '../src';
import { autoInit } from '../src/auto';
import { useSortable } from '../src/react';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

/** jsdom lays nothing out: give items rows 50 px apart (40 px tall) and groups columns 220 px apart. */
function layout(root: HTMLElement) {
  const groups = root.querySelectorAll<HTMLElement>('[data-mk-sortable-group]');
  const columns = groups.length ? [...groups] : [root];
  columns.forEach((group, column) => {
    const left = column * 220;
    group.getBoundingClientRect = () => new DOMRect(left, 0, 200, 400);
  });
  const place = () =>
    columns.forEach((group, column) => {
      [...group.querySelectorAll<HTMLElement>('[data-mk-item]')].forEach((item, row) => {
        item.getBoundingClientRect = () => new DOMRect(column * 220, row * 50, 200, 40);
      });
    });
  place();
  return place;
}

const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0 }));
const order = (root: Element) => [...root.querySelectorAll<HTMLElement>('[data-mk-item]')].map((item) => item.dataset.mkId).join('');
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const list = `<ul class="lista">
  <li data-mk-item data-mk-id="a">Alfa <button>editar</button></li>
  <li data-mk-item data-mk-id="b">Beta</li>
  <li data-mk-item data-mk-id="c">Gama <span data-mk-sort-handle>⋮</span></li>
</ul>`;

describe('sortable (pointer)', () => {
  test('past 6 px the item lifts into a copy; dropping reorders the DOM and reports it', () => {
    media.reduced = true;
    const host = mount(list);
    const root = host.querySelector('ul')!;
    layout(root);
    const onReorder = vi.fn();
    const sortable = createSortable(root, { onReorder });
    const events: ReorderDetail[] = [];
    root.addEventListener('mk:reorder', (event) => events.push((event as CustomEvent<ReorderDetail>).detail));
    const first = root.querySelector<HTMLElement>('[data-mk-id="a"]')!;
    pointer(first, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 12, 13);
    expect(sortable.dragging).toBe(false);
    pointer(window, 'pointermove', 12, 130);
    expect(sortable.dragging).toBe(true);
    expect(first.hasAttribute('data-mk-dragging')).toBe(true);
    expect(root.hasAttribute('data-mk-sorting')).toBe(true);
    const clone = root.querySelector<HTMLElement>('[data-mk-sortable-clone]')!;
    expect(clone.style.position).toBe('fixed');
    expect(clone.hasAttribute('data-mk-item')).toBe(false);
    expect(clone.getAttribute('aria-hidden')).toBe('true');
    pointer(window, 'pointerup', 12, 130);
    expect(order(root)).toBe('bca');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: 'a', fromGroup: '', toGroup: '', fromIndex: 0, toIndex: 2, groupChanged: false, afterId: 'c', beforeId: null });
    expect(onReorder).toHaveBeenCalledWith(events[0]);
    expect(root.querySelector('[data-mk-sortable-clone]')).toBeNull();
    expect(first.hasAttribute('data-mk-dragging')).toBe(false);
    expect(root.hasAttribute('data-mk-sorting')).toBe(false);
    expect(sortable.dragging).toBe(false);
    // Measuring transforms leaves nothing inline behind.
    expect([...root.querySelectorAll('[data-mk-item]')].map((item) => item.getAttribute('style') ?? '')).toEqual(['', '', '']);
    sortable.destroy();
  });

  test('with motion the neighbours slide to open a gap, and the copy lands', () => {
    const host = mount(list);
    const root = host.querySelector('ul')!;
    layout(root);
    const sortable = createSortable(root);
    const [a, b, c] = [...root.querySelectorAll<HTMLElement>('[data-mk-item]')];
    pointer(a!, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 10, 80);
    // Over the second row: b slides up into a's place, c stays.
    expect(gsap.getTweensOf(b!)).toHaveLength(1);
    expect(gsap.getTweensOf(c!)).toHaveLength(0);
    pointer(window, 'pointerup', 10, 80);
    expect(order(root)).toBe('bac');
    expect(b!.style.transform).toBe('');
    expect(c!.style.transform).toBe('');
    expect(root.querySelector('[data-mk-sortable-clone]')).not.toBeNull();
    expect(a!.hasAttribute('data-mk-dragging')).toBe(true);
    sortable.destroy();
    expect(root.querySelector('[data-mk-sortable-clone]')).toBeNull();
    expect(a!.hasAttribute('data-mk-dragging')).toBe(false);
  });

  test('a click (under 6 px), a press on a control, Escape and a cancelled mk:reorder change nothing', () => {
    media.reduced = true;
    const host = mount(list);
    const root = host.querySelector('ul')!;
    layout(root);
    const onReorder = vi.fn();
    const sortable = createSortable(root, { onReorder });
    const a = root.querySelector<HTMLElement>('[data-mk-id="a"]')!;
    pointer(a, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 13, 12);
    pointer(window, 'pointerup', 13, 12);
    pointer(a.querySelector('button')!, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 10, 130);
    expect(sortable.dragging).toBe(false);
    pointer(window, 'pointerup', 10, 130);
    pointer(a, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 10, 130);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(sortable.dragging).toBe(false);
    pointer(window, 'pointerup', 10, 130);
    const veto = (event: Event) => event.preventDefault();
    root.addEventListener('mk:reorder', veto);
    pointer(a, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 10, 130);
    pointer(window, 'pointerup', 10, 130);
    expect(order(root)).toBe('abc');
    expect(onReorder).not.toHaveBeenCalled();
    sortable.destroy();
  });

  test('handle: only the handle drags', () => {
    media.reduced = true;
    const host = mount(list);
    const root = host.querySelector('ul')!;
    layout(root);
    const sortable = createSortable(root, { handle: true });
    pointer(root.querySelector('[data-mk-id="b"]')!, 'pointerdown', 10, 60);
    pointer(window, 'pointermove', 10, 10);
    expect(sortable.dragging).toBe(false);
    pointer(window, 'pointerup', 10, 10);
    pointer(root.querySelector('[data-mk-sort-handle]')!, 'pointerdown', 10, 110);
    pointer(window, 'pointermove', 10, 10);
    expect(sortable.dragging).toBe(true);
    pointer(window, 'pointerup', 10, 10);
    expect(order(root)).toBe('cab');
    sortable.destroy();
  });

  test('between groups; a locked group refuses drops', () => {
    media.reduced = true;
    const host = mount(`<div class="tablero">
      <ul data-mk-sortable-group="todo"><li data-mk-item data-mk-id="1">Uno</li><li data-mk-item data-mk-id="2">Dos</li></ul>
      <ul data-mk-sortable-group="done"><li data-mk-item data-mk-id="3">Tres</li></ul>
      <ul data-mk-sortable-group="archived" data-mk-sortable-locked></ul>
    </div>`);
    const root = host.firstElementChild as HTMLElement;
    layout(root);
    const onReorder = vi.fn();
    const sortable = createSortable(root, { onReorder });
    pointer(root.querySelector('[data-mk-id="1"]')!, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 470, 10);
    pointer(window, 'pointerup', 470, 10);
    expect(onReorder).not.toHaveBeenCalled();
    pointer(root.querySelector('[data-mk-id="1"]')!, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 250, 10);
    pointer(window, 'pointerup', 250, 10);
    expect(onReorder).toHaveBeenCalledWith(expect.objectContaining({ id: '1', fromGroup: 'todo', toGroup: 'done', toIndex: 0, groupChanged: true, beforeId: '3' }));
    expect(order(root.querySelector('[data-mk-sortable-group="done"]')!)).toBe('13');
    sortable.destroy();
  });

  test('mutate: false leaves the DOM to the app and lands on what it renders', async () => {
    media.reduced = true;
    const host = mount(list);
    const root = host.querySelector('ul')!;
    layout(root);
    const sortable = createSortable(root, {
      mutate: false,
      onReorder: (detail) => {
        // The app renders the new order (here: by hand).
        const items = [...root.querySelectorAll<HTMLElement>('[data-mk-item]')];
        const next = moveItem(items, detail.fromIndex, detail.toIndex);
        root.append(...next);
      },
    });
    pointer(root.querySelector('[data-mk-id="a"]')!, 'pointerdown', 10, 10);
    pointer(window, 'pointermove', 10, 80);
    pointer(window, 'pointerup', 10, 80);
    await flush();
    expect(order(root)).toBe('bac');
    expect(root.querySelector('[data-mk-sortable-clone]')).toBeNull();
    sortable.destroy();
  });
});

describe('sortable (keyboard)', () => {
  test('Space lifts, arrows move, Enter drops; each step is announced', async () => {
    media.reduced = true;
    const host = mount(list);
    const root = host.querySelector('ul')!;
    const onReorder = vi.fn();
    const sortable = createSortable(root, { onReorder });
    const b = root.querySelector<HTMLElement>('[data-mk-id="b"]')!;
    expect(b.getAttribute('tabindex')).toBe('0');
    expect(root.querySelector('[data-mk-id="c"]')!.hasAttribute('tabindex')).toBe(false);
    b.focus();
    const key = (name: string) => b.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    key(' ');
    expect(b.hasAttribute('data-mk-sort-grabbed')).toBe(true);
    const live = document.querySelector('[aria-live="assertive"]')!;
    expect(live.textContent).toContain('posición 2 de 3');
    key('ArrowUp');
    await flush();
    expect(order(root)).toBe('bac');
    expect(onReorder).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b', fromIndex: 1, toIndex: 0, beforeId: 'a' }));
    expect(live.textContent).toBe('Posición 1 de 3.');
    expect(document.activeElement).toBe(b);
    key('Enter');
    expect(b.hasAttribute('data-mk-sort-grabbed')).toBe(false);
    expect(live.textContent).toBe('Elemento soltado en la posición 1 de 3.');
    sortable.destroy();
    expect(b.hasAttribute('tabindex')).toBe(false);
    expect(document.querySelector('[aria-live="assertive"]')).toBeNull();
  });

  test('Escape puts it back where it was', async () => {
    media.reduced = true;
    const host = mount(list);
    const root = host.querySelector('ul')!;
    const sortable = createSortable(root);
    const a = root.querySelector<HTMLElement>('[data-mk-id="a"]')!;
    a.focus();
    const key = (name: string) => a.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    key('Enter');
    key('ArrowDown');
    await flush();
    key('ArrowDown');
    await flush();
    expect(order(root)).toBe('bca');
    key('Escape');
    await flush();
    expect(order(root)).toBe('abc');
    expect(document.querySelector('[aria-live="assertive"]')!.textContent).toBe('Movimiento cancelado.');
    sortable.destroy();
  });
});

/** A 3-column grid: cells 100 × 80 every 110 px across and 90 px down. */
function grid(root: HTMLElement) {
  const place = () =>
    [...root.querySelectorAll<HTMLElement>('[data-mk-item]')].forEach((item, i) => {
      item.getBoundingClientRect = () => new DOMRect((i % 3) * 110, Math.floor(i / 3) * 90, 100, 80);
    });
  root.getBoundingClientRect = () => new DOMRect(0, 0, 320, 260);
  place();
  return place;
}
const cells = (ids: string) =>
  `<ul class="rejilla">${[...ids].map((id) => `<li data-mk-item data-mk-id="${id}">${id}</li>`).join('')}</ul>`;
const offset = (el: HTMLElement) => [Number(gsap.getProperty(el, 'x')), Number(gsap.getProperty(el, 'y'))];

describe('sortable (grid)', () => {
  test('auto-detects a wrapping grid: dragging item 0 over item 4’s slot puts it there', () => {
    media.reduced = true;
    const host = mount(cells('abcdef'));
    const root = host.querySelector('ul')!;
    grid(root);
    const onReorder = vi.fn();
    const sortable = createSortable(root, { onReorder });
    pointer(root.querySelector('[data-mk-id="a"]')!, 'pointerdown', 50, 40);
    // Item 4 (e) sits at column 1, row 1: centre (160, 130).
    pointer(window, 'pointermove', 160, 130);
    pointer(window, 'pointerup', 160, 130);
    expect(order(root)).toBe('bcdeaf');
    expect(onReorder).toHaveBeenCalledWith(expect.objectContaining({ id: 'a', fromIndex: 0, toIndex: 4, afterId: 'e' }));
    sortable.destroy();
  });

  test('while dragging, the others travel to their new slots in both axes', () => {
    const host = mount(cells('abcdef'));
    const root = host.querySelector('ul')!;
    grid(root);
    const sortable = createSortable(root);
    const [a, b, c, d, e, f] = [...root.querySelectorAll<HTMLElement>('[data-mk-item]')];
    pointer(a!, 'pointerdown', 50, 40);
    pointer(window, 'pointermove', 160, 130);
    for (const tween of gsap.getTweensOf([b!, c!, d!, e!])) tween.progress(1);
    // b → slot 0, c → slot 1, d (row 1 col 0) → slot 2 (row 0 col 2), e → slot 3; f stays.
    expect(offset(b!)).toEqual([-110, 0]);
    expect(offset(c!)).toEqual([-110, 0]);
    expect(offset(d!)).toEqual([220, -90]);
    expect(offset(e!)).toEqual([-110, 0]);
    expect(gsap.getTweensOf(f!)).toHaveLength(0);
    // Outside every cell the nearest slot wins (here f's: 5).
    pointer(window, 'pointermove', 325, 130);
    for (const tween of gsap.getTweensOf([b!, c!, d!, e!, f!])) tween.progress(1);
    expect(offset(f!)).toEqual([-110, 0]);
    pointer(window, 'pointerup', 325, 130);
    expect(order(root)).toBe('bcdefa');
    sortable.destroy();
    expect(root.querySelector('[data-mk-sortable-clone]')).toBeNull();
    expect([...root.querySelectorAll('[data-mk-item]')].map((item) => item.getAttribute('style') ?? '')).toEqual(['', '', '', '', '', '']);
  });

  test('axis: "grid" into another grid opens the next cell past its last item', () => {
    media.reduced = true;
    const host = mount(`<div>
      <ul data-mk-sortable-group="uno"><li data-mk-item data-mk-id="a">a</li><li data-mk-item data-mk-id="b">b</li></ul>
      <ul data-mk-sortable-group="dos"><li data-mk-item data-mk-id="x">x</li><li data-mk-item data-mk-id="y">y</li><li data-mk-item data-mk-id="z">z</li><li data-mk-item data-mk-id="w">w</li></ul>
    </div>`);
    const root = host.firstElementChild as HTMLElement;
    const [uno, dos] = [...root.querySelectorAll<HTMLElement>('[data-mk-sortable-group]')];
    uno!.getBoundingClientRect = () => new DOMRect(0, 0, 320, 200);
    dos!.getBoundingClientRect = () => new DOMRect(400, 0, 320, 200);
    [uno!, dos!].forEach((group, g) =>
      [...group.querySelectorAll<HTMLElement>('[data-mk-item]')].forEach((item, i) => {
        item.getBoundingClientRect = () => new DOMRect(g * 400 + (i % 3) * 110, Math.floor(i / 3) * 90, 100, 80);
      }),
    );
    const onReorder = vi.fn();
    const sortable = createSortable(root, { axis: 'grid', onReorder });
    pointer(root.querySelector('[data-mk-id="a"]')!, 'pointerdown', 50, 40);
    // Slot 4 of «dos» (after w) is column 1, row 1: left 510, top 90.
    pointer(window, 'pointermove', 560, 130);
    pointer(window, 'pointerup', 560, 130);
    expect(onReorder).toHaveBeenCalledWith(expect.objectContaining({ fromGroup: 'uno', toGroup: 'dos', toIndex: 4, afterId: 'w' }));
    expect(order(dos!)).toBe('xyzwa');
    sortable.destroy();
  });

  test('a single row is read as x: the pointer’s x picks the place', () => {
    media.reduced = true;
    const host = mount(cells('abc'));
    const root = host.querySelector('ul')!;
    grid(root);
    const sortable = createSortable(root);
    pointer(root.querySelector('[data-mk-id="a"]')!, 'pointerdown', 50, 40);
    pointer(window, 'pointermove', 280, 40);
    pointer(window, 'pointerup', 280, 40);
    expect(order(root)).toBe('bca');
    sortable.destroy();
  });

  test('keyboard: left/right step, up/down change row, past the edge nothing breaks', async () => {
    media.reduced = true;
    const host = mount(cells('abcdefg'));
    const root = host.querySelector('ul')!;
    const place = grid(root);
    const onReorder = vi.fn();
    const sortable = createSortable(root, { onReorder });
    const b = root.querySelector<HTMLElement>('[data-mk-id="b"]')!;
    b.focus();
    const key = async (name: string) => {
      b.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
      await flush();
      place();
    };
    await key(' ');
    await key('ArrowDown');
    // b (row 0, col 1) goes to e's slot (row 1, col 1): index 4.
    expect(order(root)).toBe('acdebfg');
    expect(onReorder).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b', fromIndex: 1, toIndex: 4 }));
    await key('ArrowRight');
    expect(order(root)).toBe('acdefbg');
    await key('ArrowDown');
    // Row 2 holds only g (col 0): the nearest item in that row.
    expect(order(root)).toBe('acdefgb');
    await key('ArrowDown');
    expect(order(root)).toBe('acdefgb');
    await key('ArrowUp');
    expect(order(root)).toBe('acdbefg');
    await key('ArrowLeft');
    expect(order(root)).toBe('acbdefg');
    expect(document.querySelector('[aria-live="assertive"]')!.textContent).toBe('Posición 3 de 7.');
    expect(document.activeElement).toBe(b);
    sortable.destroy();
  });
});

describe('sortable integration', () => {
  test('data-mk="sortable" starts it; moveItem moves an entry', () => {
    const host = mount('<ul data-mk="sortable"><li data-mk-item data-mk-id="x">x</li></ul>');
    const stop = autoInit(host);
    expect(host.querySelector('ul')!.hasAttribute('data-mk-ready')).toBe(true);
    stop();
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  test('useSortable: the app owns the order', async () => {
    media.reduced = true;
    function List() {
      const ref = useRef<HTMLUListElement>(null);
      const [items, setItems] = useState(['uno', 'dos', 'tres']);
      useSortable(ref, { onReorder: ({ fromIndex, toIndex }) => setItems((list) => moveItem(list, fromIndex, toIndex)) });
      return (
        <ul ref={ref}>
          {items.map((item) => (
            <li key={item} data-mk-item="" data-mk-id={item}>
              {item}
            </li>
          ))}
        </ul>
      );
    }
    const { container } = render(<List />);
    const dos = container.querySelector<HTMLElement>('[data-mk-id="dos"]')!;
    dos.focus();
    await act(async () => {
      dos.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      dos.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      await flush();
    });
    expect(order(container)).toBe('unotresdos');
    expect(document.activeElement).toBe(dos);
  });
});
