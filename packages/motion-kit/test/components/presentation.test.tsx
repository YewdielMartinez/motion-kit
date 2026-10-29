import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createEmptyState } from '../../src/components/empty-state/engine';
import { EmptyState } from '../../src/components/empty-state/react';
import { createStatCard } from '../../src/components/stat-card/engine';
import { StatCard } from '../../src/components/stat-card/react';
import { createChartTooltip } from '../../src/components/chart-tooltip/engine';
import { ChartTooltip } from '../../src/components/chart-tooltip/react';
import { createChart } from '../../src/components/chart/engine';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html: string) => mount(html).firstElementChild as HTMLElement;
const size = (element: HTMLElement, width: number, height: number) => {
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(element, 'clientHeight', { configurable: true, value: height });
  element.getBoundingClientRect = () => ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
};

describe('empty state', () => {
  test('builds the illustration, text and actions; actions report their id', () => {
    const root = host('<div class="mk-empty-state"></div>');
    const before = root.outerHTML;
    const onAction = vi.fn();
    const empty = createEmptyState(root, { illustration: 'search', title: 'Sin resultados', description: 'Prueba con otras palabras.', actions: [{ id: 'clear', label: 'Borrar filtros' }, { id: 'new', label: 'Crear' }], onAction });
    expect(root.getAttribute('role')).toBe('status');
    expect(root.querySelector('[data-mk-empty-illustration] svg [data-mk-part="orbit"]')).not.toBeNull();
    expect(root.querySelector('[data-mk-empty-title]')!.textContent).toBe('Sin resultados');
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-mk-action]')];
    expect(buttons.map((b) => b.className)).toEqual(['mk-button mk-button--primary', 'mk-button mk-button--tonal']);
    buttons[0]!.click();
    expect(onAction).toHaveBeenCalledWith('clear', expect.anything());
    empty.update({ illustration: 'success', title: 'Todo listo', actions: [] });
    expect(root.querySelector('[data-mk-part="draw"]')).not.toBeNull();
    expect(root.querySelector('[data-mk-empty-title]')!.textContent).toBe('Todo listo');
    expect(root.querySelector<HTMLElement>('[data-mk-empty-actions]')!.hidden).toBe(true);
    empty.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('authored content is kept; the illustration goes before it; none hides it', () => {
    const root = host('<div><p>Tu bandeja está vacía.</p></div>');
    const before = root.outerHTML;
    const empty = createEmptyState(root, { illustration: 'none' });
    expect(root.firstElementChild!.hasAttribute('data-mk-empty-illustration')).toBe(true);
    expect((root.firstElementChild as HTMLElement).hidden).toBe(true);
    expect(root.querySelector('p')!.textContent).toBe('Tu bandeja está vacía.');
    empty.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React: changing the title swaps it', () => {
    const view = render(<EmptyState title="Uno" />);
    view.rerender(<EmptyState title="Dos" />);
    expect(view.container.querySelector('[data-mk-empty-title]')!.textContent).toBe('Dos');
  });
});

describe('stat card', () => {
  test('figure, change badge, comparison, sparkline and a sentence for screen readers', () => {
    const root = host('<div class="mk-stat-card" lang="en"></div>');
    const before = root.outerHTML;
    const card = createStatCard(root, { label: 'Revenue', value: 1200, previous: 1000, series: [1, 3, 2, 5], format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } });
    expect(root.getAttribute('role')).toBe('group');
    expect(root.querySelector('[data-mk-stat-value]')!.textContent).toBe('$1,200');
    expect(root.getAttribute('data-mk-trend')).toBe('up');
    expect(root.getAttribute('data-mk-good')).toBe('good');
    expect(root.querySelector('[data-mk-stat-delta-text]')!.textContent).toBe('+20.0 %');
    expect(root.querySelector('[data-mk-stat-comparison]')!.textContent).toBe('vs. periodo anterior ($1,000)');
    expect(root.querySelector('[data-mk-stat-line]')!.getAttribute('d')).toBe('M0.00,30.00L33.33,16.00L66.67,23.00L100.00,2.00');
    expect(root.querySelector('[data-mk-stat-summary]')!.textContent).toBe('Revenue: $1,200. Sube 20.0 % vs. periodo anterior.');
    card.update({ value: 900 });
    expect(root.getAttribute('data-mk-trend')).toBe('down');
    expect(root.getAttribute('data-mk-good')).toBe('bad');
    expect(root.querySelector('[data-mk-stat-value]')!.textContent).toBe('$900');
    card.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test("positive: 'down' makes a fall good; a target fills a bar; flat has no direction", () => {
    const root = host('<div lang="es"></div>');
    createStatCard(root, { label: 'Cancelaciones', value: 80, previous: 100, positive: 'down', target: 160 });
    expect(root.getAttribute('data-mk-good')).toBe('good');
    expect(root.querySelector('[data-mk-stat-target-text]')!.textContent).toBe('50,0 % de la meta (160)');
    const flat = host('<div></div>');
    createStatCard(flat, { value: 10, previous: 10 });
    expect(flat.getAttribute('data-mk-good')).toBe('neutral');
  });

  test('React: a custom formatter and updates', () => {
    const view = render(<StatCard label="Usuarios" value={10} format={(n) => `${Math.round(n)} u`} />);
    view.rerender(<StatCard label="Usuarios" value={25} format={(n) => `${Math.round(n)} u`} />);
    expect(view.container.querySelector('[data-mk-stat-value]')!.textContent).toBe('25 u');
  });
});

describe('chart tooltip', () => {
  const SERIES = [
    { name: 'Ingresos', values: [100, 150, 120], color: '#ff8800' },
    { name: 'Gastos', values: [60, 50, 90] },
  ];

  test('standalone: pointer picks the nearest point; rows, change, total; guide and markers', () => {
    const root = host('<div class="mk-chart-tooltip" lang="es"></div>');
    size(root, 300, 200);
    const onIndexChange = vi.fn();
    const tooltip = createChartTooltip(root, { labels: ['Ene', 'Feb', 'Mar'], series: SERIES, min: 0, max: 200, onIndexChange });
    fireEvent.pointerMove(root, { clientX: 140, clientY: 50 });
    expect(tooltip.index).toBe(1);
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(root.querySelector('[data-mk-ct-title]')!.textContent).toBe('Feb');
    const rows = [...root.querySelectorAll('[data-mk-ct-row]')].map((row) => row.querySelector('[data-mk-ct-value]')!.textContent);
    expect(rows).toEqual(['150', '50', '200']);
    expect(root.querySelector('[data-mk-ct-delta]')!.textContent).toBe('▲ 50,0 %');
    expect(root.querySelectorAll('[data-mk-ct-delta]')[1]!.textContent).toBe('▼ 16,7 %');
    expect(root.querySelector<HTMLElement>('[data-mk-ct-guide]')!.hidden).toBe(false);
    expect(root.querySelectorAll('[data-mk-ct-marker]').length).toBe(2);
    fireEvent.pointerLeave(root, { pointerType: 'mouse' });
    expect(tooltip.index).toBeNull();
  });

  test('a click pins it past pointerleave; Escape releases; keyboard moves and announces', () => {
    const root = host('<div></div>');
    size(root, 300, 200);
    const tooltip = createChartTooltip(root, { labels: ['A', 'B', 'C'], series: SERIES, share: true, sort: true });
    expect(root.getAttribute('tabindex')).toBe('0');
    fireEvent.pointerMove(root, { clientX: 290 });
    fireEvent.click(root);
    expect(tooltip.pinned).toBe(true);
    fireEvent.pointerLeave(root, { pointerType: 'mouse' });
    expect(tooltip.index).toBe(2);
    expect([...root.querySelectorAll('[data-mk-ct-name]')].map((name) => name.textContent)).toEqual(['Ingresos', 'Gastos', 'Total']);
    expect(root.querySelector('[data-mk-ct-delta]')!.textContent).toContain('% del total');
    fireEvent.keyDown(root, { key: 'Escape' });
    expect(tooltip.pinned).toBe(false);
    expect(tooltip.index).toBeNull();
    fireEvent.keyDown(root, { key: 'End' });
    expect(tooltip.index).toBe(2);
    expect(root.querySelector('[role="status"]')!.textContent).toMatch(/^C\. Ingresos: 120/);
  });

  test("over the kit's chart it follows the chart's selection; the chart's own card stays hidden", () => {
    const root = host('<div class="mk-chart-tooltip"><div class="mk-chart"></div></div>');
    const chart = createChart(root.querySelector<HTMLElement>('.mk-chart')!, { labels: ['Ene', 'Feb'], series: SERIES.map((s) => ({ ...s, values: s.values.slice(0, 2) })), tooltip: false });
    const tooltip = createChartTooltip(root);
    expect(root.hasAttribute('tabindex')).toBe(false);
    chart.select(1);
    expect(tooltip.index).toBe(1);
    expect(root.querySelector('[data-mk-ct-title]')!.textContent).toBe('Feb');
    expect(root.querySelector<HTMLElement>('[data-mk-chart-tooltip]')!.hidden).toBe(true);
    expect(root.querySelectorAll('[data-mk-ct-row]').length).toBe(3);
    chart.select(null);
    expect(tooltip.index).toBeNull();
  });

  test('React and destroy', () => {
    const root = host('<div></div>');
    const before = root.outerHTML;
    createChartTooltip(root, { labels: ['A'], series: SERIES }).destroy();
    expect(root.outerHTML).toBe(before);
    const view = render(<ChartTooltip labels={['A', 'B']} series={SERIES} label="Ventas"><svg /></ChartTooltip>);
    expect(view.container.querySelector('.mk-chart-tooltip')!.getAttribute('aria-label')).toBe('Ventas');
  });
});

describe('chart additions', () => {
  test('mk:select carries the point and each series with its previous value', () => {
    const root = host('<div></div>');
    const details: Array<Record<string, unknown>> = [];
    root.addEventListener('mk:select', (event) => details.push((event as CustomEvent).detail));
    const chart = createChart(root, { labels: ['A', 'B'], series: [{ name: 'Uno', values: [1, 3], color: 'red' }] });
    chart.select(1);
    expect(details[0]).toMatchObject({ index: 1, label: 'B', series: [{ name: 'Uno', color: 'red', value: 3, previous: 1 }] });
    expect(typeof details[0]!.x).toBe('number');
  });
});
