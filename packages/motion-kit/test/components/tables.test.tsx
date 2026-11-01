import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createDataTable, type DataColumn } from '../../src/components/data-table/engine';
import { DataTable } from '../../src/components/data-table/react';
import { createEditableTable, type EditableColumn } from '../../src/components/editable-table/engine';
import { EditableTable } from '../../src/components/editable-table/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

type Order = { id: number; cliente: string; monto: number; fecha: string; pagado: boolean; estado: string };
const NAMES = ['Ana Gómez', 'Luis Peña', 'Sofía Ruiz', 'Tomás Ibáñez', 'Elena Castro'];
const ROWS: Order[] = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  cliente: NAMES[i % 5]!,
  monto: 100 * ((i * 7) % 23) + 50,
  fecha: `2026-10-${String((i % 28) + 1).padStart(2, '0')}`,
  pagado: i % 3 === 0,
  estado: ['nuevo', 'enviado', 'entregado'][i % 3]!,
}));
const COLUMNS: DataColumn<Order>[] = [
  { key: 'cliente', label: 'Cliente' },
  { key: 'monto', label: 'Monto', type: 'number' },
  { key: 'fecha', label: 'Fecha', type: 'date' },
  { key: 'pagado', label: 'Pagado', type: 'boolean' },
  { key: 'estado', label: 'Estado', type: 'select', options: [{ value: 'nuevo', label: 'Nuevo' }, { value: 'enviado', label: 'Enviado' }, { value: 'entregado', label: 'Entregado' }] },
];
const host = () => mount('<div class="mk-data-table"></div>').firstElementChild as HTMLElement;
const bodyText = (root: Element, key = 'cliente') => [...root.querySelectorAll(`tbody td[data-key="${key}"]`)].map((td) => td.textContent);
const ids = (root: Element) => [...root.querySelectorAll<HTMLElement>('tbody tr')].map((tr) => Number(tr.dataset.id));

describe('data table', () => {
  test('a page of rows under sortable headers, values in the page language; destroy restores', () => {
    const root = host();
    const table = createDataTable(root, { columns: COLUMNS, rows: ROWS, caption: 'Pedidos' });
    const headers = [...root.querySelectorAll('thead th')];
    expect(headers.map((th) => th.textContent)).toEqual(['Cliente', 'Monto', 'Fecha', 'Pagado', 'Estado']);
    expect(headers[1]!.getAttribute('aria-sort')).toBe('none');
    expect(root.querySelector('caption')!.textContent).toBe('Pedidos');
    expect(root.querySelectorAll('tbody tr').length).toBe(10);
    const first = root.querySelector('tbody tr')!;
    expect([...first.querySelectorAll('td')].map((td) => td.textContent)).toEqual(['Ana Gómez', '50', '1 oct 2026', 'Sí', 'Nuevo']);
    expect(first.querySelector('td[data-key="monto"]')!.getAttribute('data-align')).toBe('end');
    expect(root.querySelector('[data-mk-dt-range]')!.textContent).toBe('1–10 de 23');
    expect(root.querySelector('[data-mk-dt-page]')!.textContent).toBe('1 / 3');
    expect(table.pageCount).toBe(3);
    table.destroy();
    expect(root.outerHTML).toBe('<div class="mk-data-table"></div>');
  });

  test('sorting: ascending, descending, none; empty cells last', () => {
    const root = host();
    const onSortChange = vi.fn();
    const rows = [...ROWS.slice(0, 4), { ...ROWS[4]!, monto: null as unknown as number }];
    createDataTable(root, { columns: COLUMNS, rows, onSortChange });
    const button = root.querySelector<HTMLButtonElement>('th[data-key="monto"] [data-mk-dt-sort]')!;
    button.click();
    expect(button.closest('th')!.getAttribute('aria-sort')).toBe('ascending');
    expect(bodyText(root, 'monto')).toEqual(['50', '750', '1450', '2150', '']);
    button.click();
    expect(button.closest('th')!.getAttribute('aria-sort')).toBe('descending');
    expect(bodyText(root, 'monto')).toEqual(['2150', '1450', '750', '50', '']);
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'monto', direction: 'desc' });
    button.click();
    expect(button.closest('th')!.getAttribute('aria-sort')).toBe('none');
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  test('the search marks what matches; filters narrow it and say how', () => {
    const root = host();
    const onFilterChange = vi.fn();
    const table = createDataTable(root, { columns: COLUMNS, rows: ROWS, onFilterChange });
    const input = root.querySelector<HTMLInputElement>('[data-mk-dt-search] input')!;
    input.value = 'sofia';
    fireEvent.input(input);
    expect(new Set(bodyText(root))).toEqual(new Set(['Sofía Ruiz']));
    expect(root.querySelector('tbody mark')!.textContent).toBe('Sofía');
    expect(root.querySelector('[data-mk-dt-range]')!.textContent).toBe('1–5 de 5');
    table.setQuery('');
    table.setFilter({ id: 'g', combinator: 'and', rules: [{ id: 'r', field: 'estado', operator: 'is', value: 'enviado' }] });
    expect(table.results.length).toBe(8);
    expect(root.querySelector('[data-mk-dt-active]')!.hasAttribute('hidden')).toBe(false);
    expect(root.querySelector('[data-mk-dt-active] > span')!.textContent).toBe('Estado es Enviado');
    expect(root.querySelector('[data-mk-dt-count]')!.textContent).toBe('1');
    expect(onFilterChange).toHaveBeenCalled();
    root.querySelector<HTMLButtonElement>('[data-mk-dt-clear]')!.click();
    expect(table.results.length).toBe(23);
    expect(root.querySelector('[data-mk-dt-active]')!.hasAttribute('hidden')).toBe(true);
  });

  test('pages: next, previous, rows per page', () => {
    const root = host();
    const onPageChange = vi.fn();
    createDataTable(root, { columns: COLUMNS, rows: ROWS, onPageChange });
    root.querySelector<HTMLButtonElement>('[data-mk-dt-next]')!.click();
    expect(ids(root)[0]).toBe(11);
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(root.querySelector('[data-mk-dt-range]')!.textContent).toBe('11–20 de 23');
    root.querySelector<HTMLButtonElement>('[data-mk-dt-next]')!.click();
    expect(root.querySelector<HTMLButtonElement>('[data-mk-dt-next]')!.disabled).toBe(true);
    root.querySelector<HTMLButtonElement>('[data-mk-dt-previous]')!.click();
    expect(ids(root)[0]).toBe(11);
    // Rows per page: a button that opens a menu like the other panels (no native select).
    expect(root.querySelector('[data-mk-dt-size] select')).toBeNull();
    const size = root.querySelector<HTMLButtonElement>('[data-mk-dt-size] button[data-mk-dt-size-button]')!;
    expect(size.textContent).toBe('10');
    expect(size.getAttribute('aria-haspopup')).toBe('menu');
    expect(size.getAttribute('aria-label')).toBe('Filas por página: 10');
    size.click();
    const menu = root.querySelector<HTMLDialogElement>('dialog[data-mk-dt-panel="size"]')!;
    expect(menu.open).toBe(true);
    expect(menu.classList.contains('mk-dt-menu')).toBe(true);
    expect(menu.querySelector('[data-mk-value="10"]')!.getAttribute('aria-checked')).toBe('true');
    menu.querySelector<HTMLButtonElement>('[data-mk-value="25"]')!.click();
    expect(root.querySelectorAll('tbody tr').length).toBe(23);
    expect(root.querySelector<HTMLElement>('[data-mk-dt-pager]')!.hidden).toBe(true);
    expect(size.textContent).toBe('25');
    expect(menu.querySelector('[data-mk-value="25"]')!.getAttribute('aria-checked')).toBe('true');
    expect(menu.querySelector('[data-mk-value="10"]')!.getAttribute('aria-checked')).toBe('false');
  });

  test('a page change slides the rows without a sideways scrollbar, then gives the scroller back', async () => {
    media.reduced = false;
    const { gsap } = await import('../../src/core/gsap');
    const root = host();
    createDataTable(root, { columns: COLUMNS, rows: ROWS });
    const scroll = root.querySelector<HTMLElement>('[data-mk-dt-scroll]')!;
    root.querySelector<HTMLButtonElement>('[data-mk-dt-next]')!.click();
    expect(scroll.style.overflowX).toBe('hidden');
    // A second change before the first slide ends keeps it hidden until the last one is done.
    root.querySelector<HTMLButtonElement>('[data-mk-dt-next]')!.click();
    for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
    expect(scroll.style.overflowX).toBe('');
  });

  test('choosing rows: boxes, the page box, Shift for a range, the bar and its actions', () => {
    const root = host();
    const onSelectionChange = vi.fn();
    const onBulkAction = vi.fn();
    const table = createDataTable(root, { columns: COLUMNS, rows: ROWS, selectable: true, bulkActions: [{ id: 'export', label: 'Exportar' }, { id: 'delete', label: 'Eliminar', danger: true }], onSelectionChange, onBulkAction });
    const box = (i: number) => root.querySelectorAll<HTMLInputElement>('tbody [data-mk-dt-check] input')[i]!;
    box(1).click();
    expect(table.selection).toEqual([2]);
    expect(root.querySelector('tbody tr[data-id="2"]')!.hasAttribute('data-selected')).toBe(true);
    const headBox = root.querySelector<HTMLElement>('thead [data-mk-dt-check]')!;
    expect(headBox.dataset.state).toBe('mixed');
    fireEvent.click(box(4), { shiftKey: true });
    expect(table.selection).toEqual([2, 3, 4, 5]);
    const bulk = root.querySelector<HTMLElement>('[data-mk-dt-bulk]')!;
    expect(bulk.hidden).toBe(false);
    // The bar takes the toolbar's place instead of covering the rows: it follows the toolbar in the markup.
    expect(bulk.previousElementSibling).toBe(root.querySelector('[data-mk-dt-bar]'));
    expect(bulk.querySelector('[data-mk-dt-bulk-label]')!.textContent).toBe('4 seleccionadas');
    headBox.querySelector('input')!.click();
    expect(table.selection.length).toBe(10);
    expect(headBox.dataset.state).toBe('true');
    const all = root.querySelector<HTMLButtonElement>('[data-mk-dt-select-all]')!;
    expect(all.hidden).toBe(false);
    expect(all.textContent).toBe('Seleccionar las 23');
    all.click();
    expect(table.selection.length).toBe(23);
    root.querySelector<HTMLButtonElement>('[data-mk-dt-bulk-actions] [data-action="export"]')!.click();
    expect(onBulkAction).toHaveBeenCalledWith('export', ROWS);
    root.querySelector<HTMLButtonElement>('[data-mk-dt-bulk-close]')!.click();
    expect(table.selection).toEqual([]);
    expect(bulk.hidden).toBe(true);
    expect(onSelectionChange).toHaveBeenLastCalledWith([], []);
  });

  test('row actions: a menu on each row; its events stay inside', () => {
    const root = host();
    const onAction = vi.fn();
    const heard = vi.fn();
    root.addEventListener('mk:select', heard);
    createDataTable(root, { columns: COLUMNS, rows: ROWS, actions: [{ id: 'edit', label: 'Editar' }, { id: 'remove', label: 'Eliminar', danger: true }], onAction });
    const button = root.querySelector<HTMLButtonElement>('tbody tr[data-id="3"] [data-mk-dt-row-menu]')!;
    expect(button.getAttribute('aria-label')).toBe('Acciones de Sofía Ruiz');
    button.click();
    const menu = root.querySelector<HTMLDialogElement>('dialog[data-mk-dt-panel="menu"]')!;
    expect(menu.classList.contains('mk-dt-menu')).toBe(true);
    expect(menu.open).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    menu.querySelector<HTMLButtonElement>('[data-mk-value="remove"]')!.click();
    expect(onAction).toHaveBeenCalledWith('remove', ROWS[2]);
    expect(heard).not.toHaveBeenCalled();
  });

  test('columns can hide and show; rows go away; loading bones; empty states', () => {
    const root = host();
    const table = createDataTable(root, { columns: COLUMNS, rows: ROWS.slice(0, 4), selectable: true });
    table.setColumnVisible('fecha', false);
    expect([...root.querySelectorAll('thead th[data-key]')].map((th) => th.getAttribute('data-key'))).toEqual(['cliente', 'monto', 'pagado', 'estado']);
    table.select([1, 2]);
    table.removeRows([2]);
    expect(ids(root)).toEqual([1, 3, 4]);
    expect(table.selection).toEqual([1]);
    table.setLoading(true);
    expect(root.querySelectorAll('tbody [data-mk-dt-bone]').length).toBeGreaterThan(0);
    expect(root.querySelector('table')!.getAttribute('aria-busy')).toBe('true');
    table.setRows([]);
    expect(root.querySelector('[data-mk-dt-empty]')!.textContent).toContain('Sin datos todavía');
    table.setRows(ROWS);
    table.setQuery('zzz');
    const empty = root.querySelector<HTMLElement>('[data-mk-dt-empty]')!;
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toContain('Sin resultados');
    empty.querySelector<HTMLButtonElement>('button')!.click();
    expect(table.query).toBe('');
    expect(empty.hidden).toBe(true);
  });

  test('React: new rows go in place and keep the order', () => {
    const view = render(<DataTable columns={COLUMNS} rows={ROWS.slice(0, 3)} sort={{ key: 'monto', direction: 'desc' }} />);
    expect(ids(view.container)).toEqual([3, 2, 1]);
    view.rerender(<DataTable columns={COLUMNS} rows={ROWS.slice(0, 5)} sort={{ key: 'monto', direction: 'desc' }} />);
    expect(ids(view.container)).toEqual([4, 3, 2, 5, 1]);
  });
});

describe('editable table', () => {
  type Item = { id: number; producto: string; precio: number; categoria: string; activo: boolean };
  const ITEMS: Item[] = [
    { id: 1, producto: 'Taza', precio: 189, categoria: 'cocina', activo: true },
    { id: 2, producto: 'Libreta', precio: 145, categoria: 'papeleria', activo: false },
    { id: 3, producto: 'Lámpara', precio: 899, categoria: 'hogar', activo: true },
  ];
  const EDITABLE: EditableColumn<Item>[] = [
    { key: 'producto', label: 'Producto', required: true },
    { key: 'precio', label: 'Precio', type: 'number', min: 0, validate: (value) => (Number(value) > 5000 ? 'Precio: demasiado alto' : null) },
    { key: 'categoria', label: 'Categoría', type: 'select', options: [{ value: 'cocina', label: 'Cocina' }, { value: 'papeleria', label: 'Papelería' }, { value: 'hogar', label: 'Hogar' }] },
    { key: 'activo', label: 'Activo', type: 'boolean' },
  ];
  const cell = (root: Element, id: number, key: string) => root.querySelector<HTMLTableCellElement>(`tbody tr[data-id="${id}"] td[data-key="${key}"]`)!;
  const editor = (root: Element) => root.querySelector<HTMLInputElement & HTMLSelectElement>('[data-mk-et-editor]')!;

  test('a grid: one cell takes the focus, arrows move it', () => {
    const root = host();
    createEditableTable(root, { columns: EDITABLE, rows: ITEMS });
    expect(root.querySelector('table')!.getAttribute('role')).toBe('grid');
    expect(root.querySelectorAll('td[tabindex="0"]').length).toBe(1);
    cell(root, 1, 'producto').focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell(root, 1, 'precio'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell(root, 2, 'precio'));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(cell(root, 2, 'activo'));
    expect(cell(root, 2, 'activo').tabIndex).toBe(0);
  });

  test('typing opens the editor; Enter keeps the value and goes down; the cell shows it changed', () => {
    const root = host();
    const onChange = vi.fn();
    const table = createEditableTable(root, { columns: EDITABLE, rows: ITEMS, onChange });
    cell(root, 1, 'precio').focus();
    fireEvent.keyDown(cell(root, 1, 'precio'), { key: '2' });
    const input = editor(root);
    expect(input.value).toBe('2');
    input.value = '250,5';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(root.querySelector('[data-mk-et-editor]')).toBeNull();
    expect(cell(root, 1, 'precio').textContent).toBe('250,5');
    expect(cell(root, 1, 'precio').hasAttribute('data-mk-et-dirty')).toBe(true);
    expect(document.activeElement).toBe(cell(root, 2, 'precio'));
    expect(table.changes).toEqual([{ id: 1, row: { ...ITEMS[0], precio: 250.5 }, changes: { precio: 250.5 } }]);
    expect(onChange).toHaveBeenCalled();
    expect(root.querySelector<HTMLElement>('[data-mk-et-save]')!.hidden).toBe(false);
    expect(root.querySelector('[data-mk-et-save-text]')!.textContent).toBe('1 cambio sin guardar');
  });

  test('a value that does not pass shakes and says why; Escape lets it be', () => {
    const root = host();
    const table = createEditableTable(root, { columns: EDITABLE, rows: ITEMS });
    cell(root, 2, 'precio').focus();
    fireEvent.keyDown(cell(root, 2, 'precio'), { key: 'Enter' });
    const input = editor(root);
    input.value = '9000';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('[data-mk-et-error]')!.textContent).toBe('Precio: demasiado alto');
    expect(root.querySelector<HTMLButtonElement>('[data-mk-et-save-button]')!.disabled).toBe(true);
    input.value = 'abc';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(root.querySelector('[data-mk-et-error]')!.textContent).toBe('Precio: escribe un número');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(cell(root, 2, 'precio').textContent).toBe('145');
    expect(table.dirty).toBe(false);
    expect(root.querySelector<HTMLElement>('[data-mk-et-save]')!.hidden).toBe(true);
    // A required text left empty.
    cell(root, 3, 'producto').focus();
    fireEvent.keyDown(cell(root, 3, 'producto'), { key: 'Delete' });
    expect(cell(root, 3, 'producto').textContent).toBe('Lámpara');
    expect(root.querySelector('[data-mk-et-error]')!.textContent).toBe('Producto: escribe un valor');
  });

  test('choices, checks, back to the first value; Tab moves across', () => {
    const root = host();
    const table = createEditableTable(root, { columns: EDITABLE, rows: ITEMS });
    cell(root, 2, 'categoria').focus();
    fireEvent.keyDown(cell(root, 2, 'categoria'), { key: 'F2' });
    // A choice opens the kit's menu on the cell (no system list): the current value is marked.
    const menu = root.querySelector<HTMLDialogElement>('dialog[data-mk-et-choices]')!;
    expect(menu.open).toBe(true);
    expect(menu.classList.contains('mk-select-menu')).toBe(true);
    expect(menu.querySelector('[data-mk-value="papeleria"]')!.getAttribute('aria-checked')).toBe('true');
    menu.querySelector<HTMLButtonElement>('[data-mk-value="hogar"]')!.click();
    expect(menu.open).toBe(false);
    expect(cell(root, 2, 'categoria').textContent).toBe('Hogar');
    expect(document.activeElement).toBe(cell(root, 2, 'categoria'));
    // Escape leaves it as it was.
    fireEvent.keyDown(cell(root, 2, 'categoria'), { key: 'Enter' });
    expect(menu.open).toBe(true);
    menu.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(menu.open).toBe(false);
    expect(cell(root, 2, 'categoria').textContent).toBe('Hogar');
    fireEvent.keyDown(cell(root, 2, 'categoria'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell(root, 2, 'activo'));
    fireEvent.keyDown(cell(root, 2, 'activo'), { key: ' ' });
    expect(cell(root, 2, 'activo').textContent).toBe('Sí');
    expect(table.changes[0]!.changes).toEqual({ categoria: 'hogar', activo: true });
    table.setValue(2, 'activo', false);
    table.setValue(2, 'categoria', 'papeleria');
    expect(table.dirty).toBe(false);
    expect(cell(root, 2, 'activo').hasAttribute('data-mk-et-dirty')).toBe(false);
  });

  test('saving waits on onSave; a failure keeps the changes; discard and new rows', async () => {
    const root = host();
    let fail = true;
    const onSave = vi.fn(() => (fail ? Promise.reject(new Error('red')) : Promise.resolve()));
    const table = createEditableTable(root, { columns: EDITABLE, rows: ITEMS, onSave, newRow: () => ({ producto: '', precio: 0, categoria: 'hogar', activo: true }) });
    table.setValue(3, 'precio', 799);
    expect(await table.save()).toBe(false);
    expect(root.querySelector('[data-mk-et-error]')!.textContent).toBe('No se pudo guardar: los cambios siguen aquí');
    expect(table.dirty).toBe(true);
    fail = false;
    fireEvent.keyDown(root, { key: 's', ctrlKey: true });
    await vi.waitFor(() => expect(table.dirty).toBe(false));
    expect(onSave).toHaveBeenLastCalledWith([{ id: 3, row: { ...ITEMS[2], precio: 799 }, changes: { precio: 799 } }], expect.any(Array));
    expect(cell(root, 3, 'precio').hasAttribute('data-mk-et-dirty')).toBe(false);
    table.setValue(1, 'producto', 'Taza grande');
    table.discard();
    expect(cell(root, 1, 'producto').textContent).toBe('Taza');
    root.querySelector<HTMLButtonElement>('[data-mk-et-add]')!.click();
    const fresh = root.querySelector<HTMLElement>('tbody tr')!;
    expect(fresh.hasAttribute('data-mk-et-new')).toBe(true);
    expect(document.activeElement).toBe(editor(root));
    editor(root).value = 'Florero';
    fireEvent.keyDown(editor(root), { key: 'Enter' });
    expect(table.changes).toEqual([expect.objectContaining({ isNew: true, changes: expect.objectContaining({ producto: 'Florero' }) })]);
    table.removeRows([2]);
    expect(table.changes.map((change) => change.removed ?? false)).toEqual([false, true]);
  });

  test('React: rows after a save replace the table', () => {
    const view = render(<EditableTable columns={EDITABLE} rows={ITEMS} />);
    const root = view.container.firstElementChild!;
    expect(root.classList.contains('mk-editable-table')).toBe(true);
    view.rerender(<EditableTable columns={EDITABLE} rows={[{ ...ITEMS[0]!, producto: 'Taza azul' }]} />);
    expect(cell(root, 1, 'producto').textContent).toBe('Taza azul');
  });
});
