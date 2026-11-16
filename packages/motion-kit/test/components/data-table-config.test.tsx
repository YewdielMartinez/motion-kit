import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import * as engine from '../../src/components/data-table/engine';
import { createDataTable } from '../../src/components/data-table/engine';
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
  media.reduced = true;
});
media.reduced = true;

const columns = [
  { key: 'name', label: 'Nombre' },
  { key: 'age', label: 'Edad', type: 'number' as const },
  { key: 'ok', label: 'Activo', type: 'boolean' as const },
];
const rows = [
  { id: 1, name: 'Ana', age: 31, ok: true },
  { id: 2, name: 'Luis', age: 28, ok: false },
];
const host = () => document.body.appendChild(document.createElement('div'));

describe('data-table: density, stripes and dividers', () => {
  test('the options reach the root as data attributes and change live', () => {
    const root = host();
    const table = createDataTable(root, { columns, rows, density: 'compact', striped: true, dividers: false });
    expect(root.dataset.density).toBe('compact');
    expect(root.hasAttribute('data-striped')).toBe(true);
    expect(root.dataset.dividers).toBe('false');
    table.setDensity('spacious');
    table.setStriped(false);
    table.setDividers(true);
    expect(root.dataset.density).toBe('spacious');
    expect(root.hasAttribute('data-striped')).toBe(false);
    expect(root.hasAttribute('data-dividers')).toBe(false);
    table.setDensity('regular');
    expect(root.hasAttribute('data-density')).toBe(false);
    table.destroy();
    expect(root.hasAttribute('data-density')).toBe(false);
    expect(root.hasAttribute('data-mk-ready')).toBe(false);
  });

  test('without options the root carries none of them (today\'s look)', () => {
    const root = host();
    createDataTable(root, { columns, rows });
    for (const name of ['data-density', 'data-striped', 'data-dividers']) expect(root.hasAttribute(name)).toBe(false);
  });

  test('React: the props reach the engine and change in place without recreating it', () => {
    const view = render(<DataTable columns={columns} rows={rows} density="compact" striped />);
    const root = view.container.firstElementChild as HTMLElement;
    expect(factory).toHaveBeenCalledTimes(1);
    expect(root.dataset.density).toBe('compact');
    expect(root.hasAttribute('data-striped')).toBe(true);
    const body = root.querySelector('tbody');
    view.rerender(<DataTable columns={columns} rows={rows} density="spacious" dividers={false} />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(root.dataset.density).toBe('spacious');
    expect(root.hasAttribute('data-striped')).toBe(false);
    expect(root.dataset.dividers).toBe('false');
    expect(root.querySelector('tbody')).toBe(body);
  });

  test('element: density, striped and dividers update the live instance', () => {
    defineDataTable();
    const el = document.createElement('mk-data-table') as MkDataTableElement;
    el.setAttribute('columns', JSON.stringify(columns));
    el.setAttribute('rows', JSON.stringify(rows));
    document.body.append(el);
    const instance = el.instance;
    el.setAttribute('density', 'compact');
    el.setAttribute('striped', '');
    el.setAttribute('dividers', 'false');
    expect(el.instance).toBe(instance);
    expect(el.dataset.density).toBe('compact');
    expect(el.hasAttribute('data-striped')).toBe(true);
    expect(el.dataset.dividers).toBe('false');
    el.removeAttribute('dividers');
    el.removeAttribute('density');
    expect(el.hasAttribute('data-dividers')).toBe(false);
    expect(el.hasAttribute('data-density')).toBe(false);
  });
});

describe('data-table: labels', () => {
  const english = {
    search: 'Search the table',
    searchPlaceholder: 'Search…',
    filters: 'Filters',
    columns: 'Columns',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    rows: 'Rows',
    range: '{from}–{to} of {total}',
    selectedMany: 'selected',
    selectedOne: 'selected',
    selectRow: 'Select {name}',
    selectPage: 'Select page',
    rowActions: 'Actions for {name}',
    yes: 'Yes',
    no: 'No',
    noResults: 'No results',
    selectionMany: '{count} rows selected',
  };

  test('every fixed text of the table comes from the labels', () => {
    const root = host();
    const table = createDataTable(root, { columns, rows, selectable: true, actions: [{ id: 'a', label: 'Ver' }], pageSize: 1, labels: english });
    const text = root.textContent ?? '';
    expect(root.querySelector('input[type=search]')!.getAttribute('aria-label')).toBe('Search the table');
    expect(root.querySelector<HTMLInputElement>('input[type=search]')!.placeholder).toBe('Search…');
    expect(root.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filters');
    expect(root.querySelector('[data-mk-dt-columns] span')!.textContent).toBe('Columns');
    expect(root.querySelector('[data-mk-dt-previous]')!.getAttribute('aria-label')).toBe('Previous page');
    expect(root.querySelector('[data-mk-dt-next]')!.getAttribute('aria-label')).toBe('Next page');
    expect(root.querySelector('[data-mk-dt-range]')!.textContent).toBe('1–1 of 2');
    expect(text).toContain('Rows');
    expect(root.querySelector('thead [data-mk-dt-check] input')!.getAttribute('aria-label')).toBe('Select page');
    expect(root.querySelector('tbody [data-mk-dt-check] input')!.getAttribute('aria-label')).toBe('Select Ana');
    expect(root.querySelector('[data-mk-dt-row-menu]')!.getAttribute('aria-label')).toBe('Actions for Ana');
    table.setPageSize(0);
    expect(root.textContent).toContain('Yes');
    expect(root.textContent).toContain('No');
    expect(root.textContent).not.toContain('Sí');
    table.setQuery('zzz');
    expect(root.querySelector('[data-mk-dt-empty]')!.textContent).toContain('No results');
    table.setQuery('');
    table.select([1, 2]);
    expect(root.querySelector('[data-mk-dt-bulk-label]')!.textContent).toBe('2 selected');
  });

  test('without labels the Spanish defaults stay exactly as they were', () => {
    const root = host();
    createDataTable(root, { columns, rows, selectable: true, pageSize: 1 });
    expect(root.querySelector('input[type=search]')!.getAttribute('aria-label')).toBe('Buscar en la tabla');
    expect(root.querySelector<HTMLInputElement>('input[type=search]')!.placeholder).toBe('Buscar…');
    expect(root.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filtros');
    expect(root.querySelector('[data-mk-dt-range]')!.textContent).toBe('1–1 de 2');
    expect(root.querySelector('[data-mk-dt-page]')!.textContent).toBe('1 / 2');
    expect(root.querySelector('thead [data-mk-dt-check] input')!.getAttribute('aria-label')).toBe('Seleccionar la página');
    expect(root.querySelector('table caption')!.textContent).toBe('Tabla');
    expect(root.querySelector('[role=region]')!.getAttribute('aria-label')).toBe('Tabla (desplazable)');
  });

  test('the announcements use the labels too', () => {
    const root = host();
    const table = createDataTable(root, { columns, rows, selectable: true, labels: { selectionMany: '{count} rows selected', selectionOne: '{count} row selected', sorted: 'Sorted by {column}, {direction}', ascending: 'ascending' } });
    const status = root.querySelector('[role=status]')!;
    table.sortBy('name', 'asc');
    expect(status.textContent).toBe('Sorted by Nombre, ascending');
    (root.querySelector('tbody [data-mk-dt-check] input') as HTMLInputElement).click();
    expect(status.textContent).toBe('1 row selected');
  });

  test('setLabels rewrites the texts in place and keeps the rows, sort and selection', () => {
    const root = host();
    const table = createDataTable(root, { columns, rows, selectable: true, sort: { key: 'name', direction: 'desc' } });
    table.select([2]);
    const body = table.body;
    const first = body.rows[0];
    table.setLabels(english);
    expect(table.body).toBe(body);
    expect(root.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filters');
    expect(root.querySelector('input[type=search]')!.getAttribute('aria-label')).toBe('Search the table');
    expect(root.querySelector('[data-mk-dt-range]')!.textContent).toBe('1–2 of 2');
    expect(root.querySelector('[data-mk-dt-panel=size]')!.getAttribute('aria-label')).toBe('Filas por página');
    expect(table.sort).toEqual({ key: 'name', direction: 'desc' });
    expect(table.selection).toEqual([2]);
    expect(first).toBeTruthy();
    expect(body.textContent).toContain('No');
    table.setLabels({});
    expect(root.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filtros');
  });

  test('React: labels with the same content do not recreate the table, and a new one changes the texts', () => {
    const view = render(<DataTable columns={columns} rows={rows} labels={{ filters: 'Filters' }} />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filters');
    view.rerender(<DataTable columns={columns} rows={rows} labels={{ filters: 'Filters' }} />);
    expect(factory).toHaveBeenCalledTimes(1);
    view.rerender(<DataTable columns={columns} rows={rows} labels={{ filters: 'Filtres' }} />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filtres');
  });

  test('element: the labels attribute reaches the engine and a change updates it in place', () => {
    defineDataTable();
    const el = document.createElement('mk-data-table') as MkDataTableElement;
    el.setAttribute('columns', JSON.stringify(columns));
    el.setAttribute('rows', JSON.stringify(rows));
    el.setAttribute('labels', JSON.stringify({ filters: 'Filters' }));
    document.body.append(el);
    const instance = el.instance;
    expect(el.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filters');
    el.setAttribute('labels', JSON.stringify({ filters: 'Filtres' }));
    expect(el.instance).toBe(instance);
    expect(el.querySelector('[data-mk-dt-filters] span')!.textContent).toBe('Filtres');
  });
});

describe('data-table: the stylesheet', () => {
  const css = readFileSync(resolve(__dirname, '../../src/components/data-table/data-table.css'), 'utf8');

  test('the documented variables keep today\'s values as fallbacks', () => {
    const expected: Array<[string, string]> = [
      ['--mk-dt-gap', '0.75rem'],
      ['--mk-dt-font-size', '0.875rem'],
      ['--mk-dt-control-height', '2.5rem'],
      ['--mk-dt-control-radius', '12px'],
      ['--mk-dt-search-bg', 'var(--mk-surface-3)'],
      ['--mk-dt-tool-bg', 'var(--mk-surface-1)'],
      ['--mk-dt-tool-hover-bg', 'var(--mk-surface-2)'],
      ['--mk-dt-accent', 'var(--mk-accent)'],
      ['--mk-dt-radius', '20px'],
      ['--mk-dt-bg', 'var(--mk-surface-1)'],
      ['--mk-dt-border', 'var(--mk-outline-soft)'],
      ['--mk-dt-divider', 'var(--mk-outline-soft)'],
      ['--mk-dt-row-height', '3rem'],
      ['--mk-dt-head-height', '2.75rem'],
      ['--mk-dt-cell-padding-x', '1rem'],
      ['--mk-dt-head-bg', 'var(--mk-surface-2)'],
      ['--mk-dt-head-color', 'var(--mk-muted)'],
      ['--mk-dt-head-size', '0.75rem'],
      ['--mk-dt-head-weight', '600'],
      ['--mk-dt-check-size', '1.125rem'],
      ['--mk-dt-check-radius', '5px'],
      ['--mk-dt-bulk-bg', 'var(--mk-surface-3)'],
      ['--mk-dt-foot-size', '0.8125rem'],
      ['--mk-dt-panel-radius', '20px'],
      ['--mk-dt-transition', '0.15s'],
    ];
    for (const [name, fallback] of expected) expect(css, name).toContain(`var(${name}, ${fallback})`);
  });

  test('density, stripes and dividers have rules, and the stripes never paint over hover or chosen rows', () => {
    expect(css).toContain("[data-density='compact']");
    expect(css).toContain("[data-density='spacious']");
    expect(css).toContain("[data-dividers='false']");
    expect(css).toMatch(/:where\(\.mk-data-table, mk-data-table\)\[data-striped\] :where\(/);
  });
});
