import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createRadarChart } from '../../src/components/radar-chart/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const axes = ['Velocidad', 'Calidad', 'Precio', 'Soporte', 'Diseño'];
const series = [
  { name: 'Ana', values: [8, 6, 7, 9, 5] },
  { name: 'Luis', values: [5, 9, 4, null, 7] },
];
const host = () => mount('<div class="mk-radar-chart"></div>').firstElementChild as HTMLElement;
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};

describe('radar chart', () => {
  for (const reduced of [false, true]) {
    test(`rings, spokes, a shape per series and a table; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const instance = createRadarChart(root, { axes, series, label: 'Perfil' });
      finish();
      expect(root.querySelectorAll('[data-mk-part="grid"] polygon')).toHaveLength(4);
      expect(root.querySelectorAll('[data-mk-spoke]')).toHaveLength(5);
      expect(root.querySelectorAll('[data-mk-part="edge"]')).toHaveLength(2);
      expect(root.querySelectorAll('[data-mk-part="axes"] text')).toHaveLength(5);
      expect(root.querySelector('tbody tr')!.textContent).toBe('Velocidad85');
      expect([...root.querySelectorAll('tbody tr')][3]!.textContent).toBe('Soporte9—');
      expect(root.querySelectorAll('[data-mk-chart-legend] li')).toHaveLength(2);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('the outer ring is the largest value rounded up; a value reaches its share of the radius', () => {
    media.reduced = true;
    const root = host();
    createRadarChart(root, { axes: ['A', 'B', 'C', 'D'], series: [{ name: 'x', values: [10, 5, 0, 0] }], size: 300 });
    const dots = [...root.querySelectorAll<SVGCircleElement>('[data-mk-part="dot"]')];
    const spoke = root.querySelector('[data-mk-spoke="0"]')!;
    const cy = Number(spoke.getAttribute('y1'));
    const r = cy - Number(spoke.getAttribute('y2'));
    expect(Number(dots[0]!.getAttribute('cy'))).toBeCloseTo(cy - r, 1);
    expect(Number(dots[1]!.getAttribute('cx'))).toBeCloseTo(Number(spoke.getAttribute('x1')) + r / 2, 1);
  });

  test('an axis chosen: its guide, its points and the values in the tooltip; arrows go round', () => {
    media.reduced = true;
    const root = host();
    const onSelect = vi.fn();
    const chart = createRadarChart(root, { axes, series, onSelect });
    chart.select(1);
    expect(root.querySelector<SVGElement>('[data-mk-part="guide"]')!.style.display).toBe('');
    expect(root.querySelectorAll('[data-mk-part="dot"][data-mk-on]')).toHaveLength(2);
    expect(root.querySelector('[data-mk-chart-tooltip] strong')!.textContent).toBe('Calidad');
    expect(onSelect).toHaveBeenCalledWith(1);
    const svg = root.querySelector('svg')!;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(chart.selected).toBe(4);
  });

  test('fewer than three axes is empty', () => {
    const root = host();
    createRadarChart(root, { axes: ['A', 'B'], series: [{ name: 'x', values: [1, 2] }] });
    expect(root.querySelector<HTMLElement>('[data-mk-chart-empty]')!.hidden).toBe(false);
  });
});
