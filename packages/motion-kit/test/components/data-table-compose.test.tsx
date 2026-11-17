import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { media } from '../setup';
import * as engine from '../../src/components/data-table/engine';
import { createDataTable, type DataColumn } from '../../src/components/data-table/engine';
import { DataTable } from '../../src/components/data-table/react';
import { defineDataTable, type MkDataTableElement } from '../../src/components/data-table/element';

vi.mock('../../src/components/data-table/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/data-table/engine')>();
  return { ...actual, createDataTable: vi.fn(actual.createDataTable) };
});
const factory = vi.mocked(engine.createDataTable);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  factory.mockClear();
  vi.unstubAllGlobals();
  media.reduced = true;
});
media.reduced = true;

type Row = { id: string; name: string; age: number };
const columns: DataColumn<Row>[] = [
  { key: 'name', label: 'Nombre' },
  { key: 'age', label: 'Edad', type: 'number' },
];
const rows: Row[] = [
  { id: 'a', name: 'Ana', age: 31 },
  { id: 'b', name: 'Luis', age: 28 },
  { id: 'c', name: 'Eva', age: 40 },
];
const host = () => document.body.appendChild(document.createElement('div'));
/** jsdom has no layout: the box's width is whatever the test says. */
const width = (el: HTMLElement, value: number) => Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => value });
const ids = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('tbody tr')].map((tr) => tr.dataset.id).join('');
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('data-table: reflow', () => {
  test('auto stacks the rows when the table\'s own box is narrower than the breakpoint (640 by default)', () => {
    const narrow = host();
    width(narrow, 400);
    const table = createDataTable(narrow, { columns, rows });
    expect(narrow.hasAttribute('data-mk-reflow')).toBe(true);
    expect(table.reflowed).toBe(true);
    const wide = host();
    width(wide, 900);
    createDataTable(wide, { columns, rows });
    expect(wide.hasAttribute('data-mk-reflow')).toBe(false);
  });

  test('each cell carries its column label and the table keeps its meaning through roles', () => {
    const root = host();
    width(root, 300);
    createDataTable(root, { columns, rows, selectable: true });
    const cells = root.querySelectorAll('tbody tr:first-child td[data-label]');
    expect([...cells].map((cell) => cell.getAttribute('data-label'))).toEqual(['Nombre', 'Edad']);
    expect(root.querySelector('tbody tr td[data-label]')!.hasAttribute('data-mk-dt-primary')).toBe(true);
    expect(root.querySelector('table')!.getAttribute('role')).toBe('table');
    expect(root.querySelector('tbody')!.getAttribute('role')).toBe('rowgroup');
    expect(root.querySelector('tbody tr')!.getAttribute('role')).toBe('row');
    expect(root.querySelector('tbody td')!.getAttribute('role')).toBe('cell');
    expect(root.querySelector('thead th')!.getAttribute('role')).toBe('columnheader');
    expect(root.querySelector('thead tr')!.getAttribute('role')).toBe('row');
  });

  test('reflowAt, the --mk-dt-reflow-at variable and always / never decide', () => {
    const root = host();
    width(root, 500);
    const table = createDataTable(root, { columns, rows, reflowAt: 400 });
    expect(table.reflowed).toBe(false);
    table.setReflowAt(600);
    expect(table.reflowed).toBe(true);
    table.setReflowAt(null);
    expect(table.reflowed).toBe(true);
    table.setReflow('never');
    expect(table.reflowed).toBe(false);
    expect(root.hasAttribute('data-mk-reflow')).toBe(false);
    expect(root.querySelector('table')!.hasAttribute('role')).toBe(false);
    table.setReflow('always');
    expect(table.reflowed).toBe(true);
    const styled = host();
    width(styled, 500);
    styled.style.setProperty('--mk-dt-reflow-at', '30rem');
    const spy = vi.spyOn(window, 'getComputedStyle');
    spy.mockImplementation(() => ({ getPropertyValue: (name: string) => (name === '--mk-dt-reflow-at' ? '30rem' : name === 'font-size' ? '16px' : ''), fontSize: '16px' }) as unknown as CSSStyleDeclaration);
    expect(createDataTable(styled, { columns, rows }).reflowed).toBe(false);
    spy.mockRestore();
  });

  test('a resize switches the layout and keeps the sort, the page and the selection', () => {
    const callbacks: Array<() => void> = [];
    vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { callbacks.push(callback); } observe() {} unobserve() {} disconnect() {} });
    const root = host();
    let size = 900;
    Object.defineProperty(root, 'clientWidth', { configurable: true, get: () => size });
    const table = createDataTable(root, { columns, rows, selectable: true, sort: { key: 'age', direction: 'desc' } });
    table.select(['b']);
    expect(ids(root)).toBe('cab');
    size = 420;
    callbacks.forEach((callback) => callback());
    expect(root.hasAttribute('data-mk-reflow')).toBe(true);
    expect(ids(root)).toBe('cab');
    expect(table.selection).toEqual(['b']);
    expect(root.querySelector('tr[data-id="b"]')!.hasAttribute('data-selected')).toBe(true);
    expect(table.sort).toEqual({ key: 'age', direction: 'desc' });
    size = 900;
    callbacks.forEach((callback) => callback());
    expect(root.hasAttribute('data-mk-reflow')).toBe(false);
    expect(root.querySelector('tbody tr')!.hasAttribute('role')).toBe(false);
  });

  test('destroy() disconnects the observer and leaves the markup as it was', () => {
    const root = host();
    width(root, 300);
    const before = root.outerHTML;
    const table = createDataTable(root, { columns, rows });
    table.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React and the element take reflow and reflowAt, and change them in place', () => {
    const view = render(<DataTable<Row> columns={columns} rows={rows} reflow="always" />);
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.hasAttribute('data-mk-reflow')).toBe(true);
    view.rerender(<DataTable<Row> columns={columns} rows={rows} reflow="never" />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(root.hasAttribute('data-mk-reflow')).toBe(false);
    defineDataTable();
    const el = document.createElement('mk-data-table') as MkDataTableElement;
    el.setAttribute('columns', JSON.stringify(columns));
    el.setAttribute('rows', JSON.stringify(rows));
    el.setAttribute('reflow', 'always');
    document.body.append(el);
    const instance = el.instance;
    expect(el.hasAttribute('data-mk-reflow')).toBe(true);
    el.setAttribute('reflow', 'never');
    expect(el.instance).toBe(instance);
    expect(el.hasAttribute('data-mk-reflow')).toBe(false);
    width(el, 200);
    el.setAttribute('reflow', 'auto');
    expect(el.hasAttribute('data-mk-reflow')).toBe(true);
  });
});

describe('data-table: row actions that swipe', () => {
  const rowActions = [
    { id: 'archivar', label: 'Archivar' },
    { id: 'eliminar', label: 'Eliminar', tone: 'danger' as const, remove: true },
  ];

  test('stacked: each row has its actions behind a face; the swipe reports the action with the data row', () => {
    const root = host();
    const onAction = vi.fn();
    const events: unknown[] = [];
    root.addEventListener('mk:action', (event) => events.push((event as CustomEvent).detail));
    createDataTable(root, { columns, rows, rowActions, reflow: 'always', onAction });
    const first = root.querySelector('tbody tr')!;
    expect(first.hasAttribute('data-mk-swipe-row')).toBe(true);
    expect(first.querySelector('[data-mk-swipe-actions="right"]')).not.toBeNull();
    expect(first.querySelector('[data-mk-swipe-content]')!.querySelectorAll('td').length).toBe(2);
    root.querySelector<HTMLButtonElement>('tr[data-id="a"] [data-mk-swipe-action="archivar"]')!.click();
    expect(onAction).toHaveBeenCalledWith('archivar', rows[0]);
    // The table's event carries the data row, not the swipe engine's element.
    expect(events).toEqual([{ action: 'archivar', row: rows[0] }]);
  });

  test('a removing action folds the row away and the table drops it from its data', () => {
    const root = host();
    const onAction = vi.fn();
    const table = createDataTable(root, { columns, rows, rowActions, reflow: 'always', onAction });
    root.querySelector<HTMLButtonElement>('tr[data-id="b"] [data-mk-swipe-action="eliminar"]')!.click();
    expect(onAction).toHaveBeenCalledWith('eliminar', rows[1]);
    expect(table.rows.map((row) => row.id)).toEqual(['a', 'c']);
    expect(ids(root)).toBe('ac');
  });

  test('wide: the same actions are in the row menu and run the same way; the swipe machinery is not there', () => {
    const root = host();
    width(root, 900);
    const onAction = vi.fn();
    const table = createDataTable(root, { columns, rows, rowActions, actions: [{ id: 'ver', label: 'Ver' }], onAction });
    expect(root.querySelector('[data-mk-swipe-row]')).toBeNull();
    const menu = root.querySelector('[data-mk-dt-panel="menu"]')!;
    expect([...menu.querySelectorAll('[data-mk-item]')].map((item) => item.textContent)).toEqual(['Ver', 'Archivar', 'Eliminar']);
    expect(menu.querySelector('[data-mk-value="eliminar"]')!.hasAttribute('data-danger')).toBe(true);
    // Stacking moves the swipe actions out of the menu (they sit behind the card); the menu keeps "Ver".
    table.setReflow('always');
    expect([...menu.querySelectorAll('[data-mk-item]')].map((item) => item.textContent)).toEqual(['Ver']);
    expect(root.querySelector('tr[data-id="a"]')!.hasAttribute('data-mk-swipe-row')).toBe(true);
    table.setReflow('never');
    expect(menu.querySelectorAll('[data-mk-item]').length).toBe(3);
    expect(root.querySelector('[data-mk-swipe-row]')).toBeNull();
  });

  test('without row actions nothing changes: rows are plain and there is no actions column', () => {
    const root = host();
    createDataTable(root, { columns, rows, reflow: 'always' });
    expect(root.querySelector('[data-mk-swipe-row]')).toBeNull();
    expect(root.querySelector('[data-mk-dt-actions]')).toBeNull();
  });

  test('destroy() releases the swipe engine and leaves the markup as it was', () => {
    const root = host();
    const before = root.outerHTML;
    createDataTable(root, { columns, rows, rowActions, reflow: 'always' }).destroy();
    expect(root.outerHTML).toBe(before);
  });
});

describe('data-table: reorderable', () => {
  const drop = async (root: HTMLElement, id: string, keys: string[]) => {
    const handle = root.querySelector<HTMLElement>(`tr[data-id="${id}"] [data-mk-sort-handle]`)!;
    handle.focus();
    for (const key of keys) {
      fireEvent.keyDown(handle, { key });
      await flush();
    }
  };

  test('a handle column appears, rows are sortable items, and moving a row with the keyboard reorders the data and reports it', async () => {
    const root = host();
    width(root, 900);
    const onReorder = vi.fn();
    const heard: unknown[] = [];
    root.addEventListener('mk:reorder', (event) => heard.push((event as CustomEvent).detail));
    const table = createDataTable(root, { columns, rows, reorderable: true, onReorder });
    expect(root.querySelectorAll('tbody [data-mk-sort-handle]').length).toBe(3);
    expect(root.querySelector('tr[data-id="a"]')!.hasAttribute('data-mk-item')).toBe(true);
    expect(root.querySelector('thead th[data-mk-dt-reorder] .mk-sr-only')!.textContent).toBe('Reordenar');
    expect(root.querySelector('tr[data-id="a"] [data-mk-sort-handle]')!.getAttribute('aria-label')).toBe('Mover Ana');
    // With the keyboard every arrow is one move (and one event); a pointer drop is one.
    await drop(root, 'a', [' ', 'ArrowDown', 'ArrowDown', 'Enter']);
    expect(ids(root)).toBe('bca');
    expect(table.rows.map((row) => row.id)).toEqual(['b', 'c', 'a']);
    expect(onReorder).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a', fromIndex: 1, toIndex: 2, ids: ['b', 'c', 'a'] }));
    // Only the table's event reaches the host: the sortable's own stays on the rows.
    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every((detail) => (detail as { ids?: string[] }).ids !== undefined)).toBe(true);
    expect(table.rows.map((row) => row.id)).toEqual(['b', 'c', 'a']);
  });

  test('while a sort, a search or a filter is on the handles are off, with the reason, and come back after', async () => {
    const root = host();
    const onReorder = vi.fn();
    const table = createDataTable(root, { columns, rows, reorderable: true, onReorder });
    const handle = () => root.querySelector<HTMLElement>('tr [data-mk-sort-handle]')!;
    expect(root.getAttribute('data-mk-dt-reorder')).toBe('on');
    expect(handle().getAttribute('aria-disabled')).toBeNull();
    table.sortBy('name');
    expect(root.getAttribute('data-mk-dt-reorder')).toBe('off');
    expect(handle().getAttribute('aria-disabled')).toBe('true');
    expect(handle().title).toContain('reordenar');
    await drop(root, 'a', [' ', 'ArrowDown', 'Enter']);
    expect(onReorder).not.toHaveBeenCalled();
    table.sortBy(null);
    expect(root.getAttribute('data-mk-dt-reorder')).toBe('on');
    table.setQuery('Ana');
    expect(root.getAttribute('data-mk-dt-reorder')).toBe('off');
    table.setQuery('');
    expect(handle().hasAttribute('aria-disabled')).toBe(false);
  });

  test('on page two the positions are those of the whole list', async () => {
    const root = host();
    const many: Row[] = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, name: `N${i}`, age: i }));
    const onReorder = vi.fn();
    const table = createDataTable(root, { columns, rows: many, reorderable: true, pageSize: 3, onReorder });
    table.setPage(1);
    await drop(root, 'r3', [' ', 'ArrowDown', 'Enter']);
    expect(onReorder).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'r3', fromIndex: 3, toIndex: 4, ids: ['r0', 'r1', 'r2', 'r4', 'r3', 'r5'] }));
  });

  test('the reflowed layout keeps the handle, and destroy() releases the sortable and the markup', () => {
    const root = host();
    const before = root.outerHTML;
    const table = createDataTable(root, { columns, rows, reorderable: true, reflow: 'always', rowActions: [{ id: 'x', label: 'Quitar' }] });
    expect(root.querySelectorAll('[data-mk-swipe-content] [data-mk-sort-handle]').length).toBe(3);
    table.destroy();
    expect(root.outerHTML).toBe(before);
    expect(document.querySelector('[aria-live="assertive"]')).toBeNull();
  });

  test('a drag that starts on the handle belongs to the sortable: the card does not slide aside', async () => {
    const root = host();
    createDataTable(root, { columns, rows, reorderable: true, reflow: 'always', rowActions: [{ id: 'x', label: 'Quitar' }] });
    const handle = root.querySelector<HTMLElement>('tr[data-id="a"] [data-mk-sort-handle]')!;
    const face = root.querySelector<HTMLElement>('tr[data-id="a"] [data-mk-swipe-content]')!;
    fireEvent.pointerDown(handle, { button: 0, clientX: 300, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 200, clientY: 12, pointerId: 1 });
    expect(root.querySelector<HTMLElement>('tr[data-id="a"]')!.style.getPropertyValue('--mk-swipe-reveal')).toBe('');
    expect(face.style.transform).toBe('');
    await flush();
    expect(root.querySelector('tr[data-id="a"]')!.hasAttribute('data-mk-swipe-row')).toBe(true);
    fireEvent.pointerUp(handle, { clientX: 200, clientY: 12, pointerId: 1 });
  });

  test('React: reorderable and onReorder reach the engine', async () => {
    const onReorder = vi.fn();
    const view = render(<DataTable<Row> columns={columns} rows={rows} reorderable onReorder={onReorder} />);
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.querySelectorAll('[data-mk-sort-handle]').length).toBe(3);
    await drop(root, 'c', [' ', 'ArrowUp', 'Enter']);
    expect(onReorder).toHaveBeenCalledWith(expect.objectContaining({ id: 'c', fromIndex: 2, toIndex: 1 }));
  });
});

describe('data-table: any component inside a cell', () => {
  test('render can return an element, a cleanup function or { element, destroy }; the cleanup runs when the row goes, the cell is redrawn or the table is destroyed', () => {
    const root = host();
    const cleaned: string[] = [];
    const cols: DataColumn<Row>[] = [
      { key: 'name', label: 'Nombre' },
      {
        key: 'age',
        label: 'Control',
        render: (_value, row, cell) => {
          const control = document.createElement('button');
          control.textContent = `c-${row.id}`;
          cell.dataset.made = row.id;
          return { element: control, destroy: () => cleaned.push(row.id) };
        },
      },
      { key: 'id', label: 'Nodo', render: (_value, row) => Object.assign(document.createElement('i'), { textContent: row.id }) },
      { key: 'name', label: 'Fn', render: (_value, row, cell) => { cell.append('x'); return () => cleaned.push(`fn-${row.id}`); } },
    ];
    const table = createDataTable(root, { columns: cols, rows });
    expect(root.querySelector('tr[data-id="a"] button')!.textContent).toBe('c-a');
    expect(root.querySelector('tr[data-id="a"] i')!.textContent).toBe('a');
    table.removeRows(['a']);
    expect(cleaned).toContain('a');
    expect(cleaned).toContain('fn-a');
    cleaned.length = 0;
    table.refresh();
    expect(cleaned.sort()).toEqual(['b', 'c', 'fn-b', 'fn-c']);
    cleaned.length = 0;
    table.destroy();
    expect(cleaned.sort()).toEqual(['b', 'c', 'fn-b', 'fn-c']);
  });
});

describe('data-table: the new variables', () => {
  test('the cards, the handle and the swipe read documented variables', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const css = readFileSync(resolve(__dirname, '../../src/components/data-table/data-table.css'), 'utf8');
    for (const [name, fallback] of [
      ['--mk-dt-card-gap', '0.5rem'],
      ['--mk-dt-card-padding', '0.75rem 1rem'],
      ['--mk-dt-card-radius', '16px'],
      ['--mk-dt-card-bg', 'var(--mk-surface-2)'],
      ['--mk-dt-swipe-bg', 'var(--mk-surface-4)'],
    ]) expect(css, name).toContain(`var(${name}, ${fallback})`);
    expect(css).toContain('[data-mk-reflow]');
    expect(css).toContain('[data-mk-sort-handle]');
    expect(css).toContain('--mk-dt-reflow-at');
  });
});
