import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { createChart } from '../../src/components/chart/engine';
import { Chart } from '../../src/components/chart/react';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });

const host = () => {
  const root = mount('<div class="mk-chart" data-owner="app"></div>').firstElementChild as HTMLElement;
  Object.defineProperty(root, 'clientWidth', { configurable: true, value: 400 });
  return root;
};
const bars = (root: HTMLElement) => [...root.querySelectorAll('[data-mk-part="series"] path')];
const cells = (root: HTMLElement) => [...root.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent));

describe('chart', () => {
  test('empty data shows the empty state and no plot; zero-only data still draws a baseline scale', () => {
    const root = host();
    const chart = createChart(root, { type: 'line', labels: [], series: [], emptyLabel: 'Nada aún' });
    expect(root.querySelector<HTMLElement>('[data-mk-chart-plot]')!.hidden).toBe(true);
    expect(root.querySelector('[data-mk-chart-empty]')!.textContent).toBe('Nada aún');
    chart.select(0);
    expect(chart.selected).toBeNull();
    chart.update({ labels: ['a', 'b'], series: [{ name: 'Zero', values: [0, 0] }], axis: true });
    expect(root.querySelector<HTMLElement>('[data-mk-chart-plot]')!.hidden).toBe(false);
    const ticks = [...root.querySelectorAll('[data-mk-part="grid"] text')].map((text) => text.textContent);
    expect(ticks[0]).toBe('0');
    expect(ticks.every((tick) => !tick!.includes('NaN'))).toBe(true);
    expect(root.querySelector('[data-mk-part="line"]')!.getAttribute('d')).not.toContain('NaN');
    chart.destroy();
  });

  test('negative bars grow down from zero; grouped series sit side by side with a gap', () => {
    const root = host();
    const chart = createChart(root, { type: 'bar', labels: ['Q1', 'Q2'], series: [{ name: 'In', values: [4, -2] }, { name: 'Out', values: [3, 1] }] });
    const paths = bars(root);
    expect(paths).toHaveLength(4);
    const zero = Number(root.querySelector('[data-mk-zero]')!.getAttribute('y1'));
    const negative = paths.find((path) => path.getAttribute('data-mk-index') === '1' && path.getAttribute('data-mk-series') === '0')!;
    const ys = negative.getAttribute('d')!.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.max(...ys.filter((_, i) => i % 2 === 1))).toBeGreaterThan(zero);
    expect(root.querySelectorAll('[data-mk-chart-legend] li')).toHaveLength(2);
    expect(cells(root)).toEqual([['Q1', '4', '3'], ['Q2', '-2', '1']]);
    chart.destroy();
  });

  test('stacked bars total in the tooltip and table; labels and names are text', () => {
    const root = host();
    const chart = createChart(root, {
      type: 'bar',
      stacked: true,
      labels: ['<img src=x onerror=alert(1)>', 'W2'],
      series: [{ name: '<b>Ana</b>', values: [2, 3] }, { name: 'Luis', values: [1, null] }],
      formatValue: (value) => `${value} ses.`,
    });
    expect(root.querySelector('img, b')).toBeNull();
    expect(cells(root)[0]).toEqual(['<img src=x onerror=alert(1)>', '2 ses.', '1 ses.', '3 ses.']);
    expect(cells(root)[1]).toEqual(['W2', '3 ses.', '—', '3 ses.']);
    chart.select(0);
    const tooltip = root.querySelector<HTMLElement>('[data-mk-chart-tooltip]')!;
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain('Total3 ses.');
    expect(tooltip.querySelector('strong')!.textContent).toBe('<img src=x onerror=alert(1)>');
    chart.destroy();
  });

  test('pointer and keyboard select points; mouse leave clears, touch keeps; events and callback follow', () => {
    const root = host();
    const onSelect = vi.fn();
    const seen: unknown[] = [];
    root.addEventListener('mk:select', (event) => seen.push((event as CustomEvent).detail));
    const chart = createChart(root, { type: 'area', points: [{ label: 'Mon', value: 1 }, { label: 'Tue', value: 4 }, { label: 'Wed', value: 2 }], onSelect, label: 'Ingresos' });
    const svg = root.querySelector('svg')!;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 240, right: 400, bottom: 240, x: 0, y: 0, toJSON() {} }) as DOMRect;
    expect(svg.getAttribute('aria-label')).toContain('Ingresos');
    fireEvent.pointerMove(svg, { clientX: 390, pointerType: 'mouse' });
    expect(chart.selected).toBe(2);
    expect(root.querySelectorAll('[data-mk-part="marker"]')).toHaveLength(1);
    fireEvent.pointerLeave(svg, { pointerType: 'mouse' });
    expect(chart.selected).toBeNull();
    fireEvent.pointerDown(svg, { clientX: 220, pointerType: 'touch' });
    fireEvent.pointerLeave(svg, { pointerType: 'touch' });
    expect(chart.selected).toBe(1);
    fireEvent.keyDown(svg, { key: 'End' });
    expect(chart.selected).toBe(2);
    expect(root.querySelector('[role="status"]')!.textContent).toContain('Wed');
    fireEvent.keyDown(svg, { key: 'Escape' });
    expect(chart.selected).toBeNull();
    expect(onSelect.mock.calls.map(([index]) => index)).toEqual([2, null, 1, 2, null]);
    expect(seen[0]).toMatchObject({ index: 2, label: 'Wed', values: [2], series: [{ value: 2 }] });
    chart.destroy();
  });

  test('gaps break the line, a lone point gets a marker; update keeps a valid selection; destroy restores the root', () => {
    const root = host();
    const before = root.outerHTML;
    const chart = createChart(root, { type: 'line', labels: ['a', 'b', 'c', 'd'], series: [{ name: 'S', values: [1, null, 3, 4] }] });
    expect(root.querySelectorAll('[data-mk-part="line"]')).toHaveLength(1);
    expect(root.querySelectorAll('[data-mk-part="dot"]')).toHaveLength(1);
    chart.select(3);
    chart.update({ series: [{ name: 'S', values: [2, 2, 2, 2] }] });
    expect(chart.selected).toBe(3);
    chart.update({ labels: ['a'], series: [{ name: 'S', values: [5] }] });
    expect(chart.selected).toBeNull();
    chart.destroy();
    chart.update({ type: 'bar' });
    chart.select(0);
    expect(root.outerHTML).toBe(before);
  });

  test('React redraws on data changes without recreating and uses the latest formatter', () => {
    const view = render(<Chart type="bar" labels={['a', 'b']} series={[{ name: 'S', values: [1, 2] }]} formatValue={(n) => `${n}€`} label="Ventas" />);
    const svg = view.container.querySelector('svg')!;
    view.rerender(<Chart type="bar" labels={['a', 'b', 'c']} series={[{ name: 'S', values: [1, 2, 3] }]} formatValue={(n) => `${n} USD`} label="Ventas" />);
    expect(view.container.querySelector('svg')).toBe(svg);
    expect(cells(view.container as HTMLElement).map((row) => row[1])).toEqual(['1 USD', '2 USD', '3 USD']);
    act(() => {
      view.container.querySelector<SVGElement>('svg')!.dispatchEvent(new FocusEvent('focus'));
    });
    expect(view.container.querySelector('[data-mk-chart-tooltip]')!.textContent).toContain('1 USD');
    view.unmount();
  });

  test('Melonmind look: one series is monochrome with an end pill, baseline only unless axis is asked', () => {
    const root = host();
    const chart = createChart(root, { type: 'line', labels: ['1', '2', '3'], series: [{ name: 'Ingresado', values: [2, 5, 12] }], formatValue: (n) => `$${n}` });
    expect(root.querySelector<SVGPathElement>('[data-mk-part="line"]')!.style.stroke).toBe('var(--mk-chart-mono)');
    expect(root.querySelectorAll('[data-mk-part="grid"] line').length).toBe(1);
    expect(root.querySelectorAll('[data-mk-part="grid"] text').length).toBe(0);
    expect(root.querySelector('[data-mk-part="end"]')).not.toBeNull();
    const pill = root.querySelector<HTMLElement>('[data-mk-chart-end]')!;
    expect(pill.hidden).toBe(false);
    expect(pill.textContent).toBe('$12');
    chart.update({ series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [3, 2, 1] }] });
    expect(root.querySelector<SVGPathElement>('[data-mk-part="line"]')!.style.stroke).toBe('var(--mk-chart-1)');
    chart.update({ type: 'bar', stacked: true });
    expect(root.querySelector<HTMLElement>('[data-mk-chart-end]')!.hidden).toBe(true);
    chart.destroy();
  });

  test('new data glides from the drawn values; the table follows at once', async () => {
    const root = host();
    const chart = createChart(root, { type: 'bar', labels: ['a', 'b'], series: [{ name: 'S', values: [2, 4] }] });
    await new Promise((resolve) => setTimeout(resolve, 900));
    const settled = root.querySelector('[data-mk-index="0"]')!.getAttribute('d');
    chart.update({ series: [{ name: 'S', values: [8, 4] }] });
    expect(cells(root)[0]).toEqual(['a', '8']);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const midway = root.querySelector('[data-mk-index="0"]')!.getAttribute('d');
    expect(midway).not.toBe(settled);
    await new Promise((resolve) => setTimeout(resolve, 800));
    const final = root.querySelector('[data-mk-index="0"]')!.getAttribute('d');
    expect(final).not.toBe(midway);
    chart.destroy();
  });
});
