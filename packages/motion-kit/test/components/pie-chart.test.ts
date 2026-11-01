import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createPieChart } from '../../src/components/pie-chart/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const data = [
  { label: 'Tienda', value: 50 },
  { label: 'En línea', value: 30 },
  { label: 'Mayoreo', value: 20 },
];
const host = () => mount('<div class="mk-pie-chart"></div>').firstElementChild as HTMLElement;
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};

describe('pie chart', () => {
  for (const reduced of [false, true]) {
    test(`a donut of slices, a table and a legend; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const instance = createPieChart(root, { data, label: 'Ventas por canal' });
      finish();
      expect(root.classList.contains('mk-chart')).toBe(true);
      expect(root.querySelectorAll('[data-mk-part="series"] path')).toHaveLength(3);
      expect([...root.querySelectorAll('path')].every((path) => path.getAttribute('d'))).toBe(true);
      expect(root.querySelector('svg')!.getAttribute('aria-label')).toContain('3 partes, total 100');
      expect([...root.querySelectorAll('tbody tr')].map((row) => row.textContent!.replace(/\s/g, ''))).toEqual(['Tienda5050%', 'Enlínea3030%', 'Mayoreo2020%']);
      expect(root.querySelectorAll('[data-mk-chart-legend] li')).toHaveLength(3);
      expect(root.querySelector('[data-mk-pie-center] strong')!.textContent).toBe('100');
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('choosing a slice pulls it out, dims the rest and names it in the middle', () => {
    media.reduced = true;
    const root = host();
    const onSelect = vi.fn();
    const chart = createPieChart(root, { data, onSelect });
    chart.select(1);
    const paths = [...root.querySelectorAll<SVGPathElement>('[data-mk-part="series"] path')];
    expect(paths[1]!.style.transform).toMatch(/translate/);
    expect(paths[0]!.hasAttribute('data-mk-dim')).toBe(true);
    expect(root.querySelector('[data-mk-pie-center] strong')!.textContent).toBe('30');
    expect(root.querySelector('[data-mk-pie-center] span')!.textContent).toMatch(/^En línea · 30\s?%$/);
    expect(onSelect).toHaveBeenCalledWith(1);
    // The arrows walk the slices round.
    const svg = root.querySelector('svg')!;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(chart.selected).toBe(0);
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(chart.selected).toBeNull();
  });

  test('a pie has no middle: the tooltip speaks; empty data says so', () => {
    media.reduced = true;
    const root = host();
    const chart = createPieChart(root, { data, donut: 0 });
    expect(root.querySelector<HTMLElement>('[data-mk-pie-center]')!.hidden).toBe(true);
    chart.select(0);
    expect(root.querySelector<HTMLElement>('[data-mk-chart-tooltip]')!.hidden).toBe(false);
    expect(root.querySelector('[data-mk-chart-tooltip] strong')!.textContent).toBe('Tienda');
    chart.update({ data: [] });
    expect(root.querySelector<HTMLElement>('[data-mk-chart-empty]')!.hidden).toBe(false);
    expect(chart.selected).toBeNull();
  });

  test('new data glides the slices from their angles', () => {
    const root = host();
    const chart = createPieChart(root, { data });
    finish();
    const path = root.querySelector('[data-mk-part="series"] path')!;
    const first = path.getAttribute('d');
    chart.update({ data: data.map((slice, i) => ({ ...slice, value: i === 0 ? 80 : slice.value })) });
    expect(root.querySelector('[data-mk-part="series"] path')).toBe(path);
    finish();
    expect(path.getAttribute('d')).not.toBe(first);
  });
});
