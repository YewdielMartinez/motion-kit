import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { media } from '../setup';
import { createChart } from '../../src/components/chart/engine';
import { Chart } from '../../src/components/chart/react';
import { HeatmapChart } from '../../src/components/heatmap-chart/react';
import { PieChart } from '../../src/components/pie-chart/react';
import { MkHeatmapChartElement, defineHeatmapChart } from '../../src/components/heatmap-chart/element';

beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); document.body.replaceChildren(); media.reduced = false; });

test('a composed chart draws all three mark types on one scale and selects all values', () => {
  const root = document.createElement('div'); document.body.append(root);
  const chart = createChart(root, { type: 'composed', labels: ['A', 'B'], series: [
    { name: 'Sales', type: 'bar', values: [20, 40] },
    { name: 'Expected', type: 'line', values: [25, 35] },
    { name: 'Previous', type: 'area', values: [15, 30] },
  ] });
  expect(root.querySelectorAll('path[data-mk-index]')).toHaveLength(2);
  expect(root.querySelectorAll('[data-mk-part="line"]')).toHaveLength(2);
  expect(root.querySelectorAll('[data-mk-part="area"]')).toHaveLength(1);
  chart.select(1);
  expect(root.querySelector('[data-mk-chart-tooltip]')?.textContent).toContain('Sales40');
  expect(root.querySelector('[data-mk-chart-tooltip]')?.textContent).toContain('Expected35');
  expect(root.querySelectorAll('[data-mk-chart-legend] [data-mk-type="bar"]')).toHaveLength(1);
  chart.destroy();
});

test('a range area follows both boundaries, breaks at missing lower values and reports both in its table and tooltip', () => {
  const root = document.createElement('div'); document.body.append(root);
  const chart = createChart(root, { type: 'area', labels: ['A', 'B', 'C', 'D', 'E'], series: [{ name: 'Range', values: [8, 10, 12, 14, 16], lowerValues: [-2, 3, null, 5, 6] }] });
  expect(root.querySelectorAll('[data-mk-part="area"]')).toHaveLength(2);
  expect(root.querySelector('tbody tr')?.textContent).toBe('A-2 – 8');
  chart.select(1);
  expect(root.querySelector('[data-mk-chart-tooltip]')?.textContent).toContain('3 – 10');
  const first = root.querySelector('[data-mk-part="area"]')?.getAttribute('d');
  chart.update({ series: [{ name: 'Range', values: [8, 10, 12, 14, 16], lowerValues: [0, 4, null, 5, 6] }] });
  expect(root.querySelector('[data-mk-part="area"]')?.getAttribute('d')).not.toBe(first);
  chart.destroy();
});

test('React forwards axis and endLabel as chart options and updates them in place', () => {
  const view = render(<Chart points={[{ label: 'A', value: 1 }, { label: 'B', value: 2 }]} axis endLabel={false} />);
  const canvas = view.container.querySelector('svg');
  expect(view.container.querySelector('[data-mk-chart-end]')).toHaveProperty('hidden', true);
  expect(view.container.querySelector('[data-mk-part="grid"] text')).not.toBeNull();
  view.rerender(<Chart points={[{ label: 'A', value: 1 }, { label: 'B', value: 2 }]} axis={false} endLabel />);
  expect(view.container.querySelector('svg')).toBe(canvas);
  expect(view.container.querySelector('[data-mk-chart-end]')).toHaveProperty('hidden', false);
});

test('heatmap React updates data and callbacks while retaining the canvas', () => {
  const first = vi.fn(); const latest = vi.fn();
  const view = render(<HeatmapChart end="2026-10-31" weeks={2} data={{ '2026-10-30': 4 }} onSelect={first} />);
  const canvas = view.container.querySelector('svg')!;
  view.rerender(<HeatmapChart end="2026-10-31" weeks={2} data={{ '2026-10-30': 9 }} onSelect={latest} />);
  expect(view.container.querySelector('svg')).toBe(canvas);
  fireEvent.keyDown(canvas, { key: 'End' });
  expect(first).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalled();
  expect(view.container.querySelector('tbody')?.textContent).toContain('9');
});

test('heatmap custom elements read JSON data and update the same canvas on attribute changes', () => {
  defineHeatmapChart();
  const element = document.createElement('mk-heatmap-chart') as MkHeatmapChartElement;
  element.setAttribute('end', '2026-10-31'); element.setAttribute('weeks', '2');
  element.setAttribute('data', '{"2026-10-30":4}'); document.body.append(element);
  const canvas = element.querySelector('svg');
  element.setAttribute('data', '{"2026-10-30":12}'); element.select('2026-10-30');
  expect(element.querySelector('svg')).toBe(canvas);
  expect(element.querySelector('[data-mk-chart-tooltip]')?.textContent).toContain('12');
  element.remove(); expect(element.instance).toBeNull();
});

test('a donut updates slice colors and legend labels with same-length data', () => {
  const view = render(<PieChart data={[{ label: 'A', value: 4, color: 'red' }, { label: 'B', value: 2 }]} />);
  view.rerender(<PieChart data={[{ label: 'Renamed', value: 6, color: 'blue' }, { label: 'B', value: 2 }]} />);
  expect(view.container.querySelector<SVGElement>('[data-mk-part="series"] path')?.style.fill).toBe('blue');
  expect(view.container.querySelector('[data-mk-chart-legend]')?.textContent).toContain('Renamed');
});
