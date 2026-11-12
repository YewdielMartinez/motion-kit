import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createHeatmapChart } from '../../src/components/heatmap-chart/engine';
import { gsap } from '../../src/core/gsap';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('heatmap-chart', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-heatmap-chart"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createHeatmapChart(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('the entrance is one CSS animation: no tween per cell, each cell only gets its delay', () => {
    const to = vi.spyOn(gsap, 'to');
    const fromTo = vi.spyOn(gsap, 'fromTo');
    const from = vi.spyOn(gsap, 'from');
    const root = mount('<div class="mk-heatmap-chart"></div>').firstElementChild as HTMLElement;
    const instance = createHeatmapChart(root, { end: '2026-10-31', weeks: 53, data: { '2026-10-30': 4 } });
    const cells = [...root.querySelectorAll<SVGRectElement>('[data-mk-part="cells"] rect')];
    expect(cells.length).toBeGreaterThan(360);
    const targets = [...to.mock.calls, ...fromTo.mock.calls, ...from.mock.calls].flatMap((call) => [call[0]].flat());
    expect(targets.some((target) => target instanceof SVGRectElement || (Array.isArray(target) && target.length > 50))).toBe(false);
    expect(root.querySelector('[data-mk-part="cells"]')!.hasAttribute('data-mk-enter')).toBe(true);
    expect(cells[0]!.style.getPropertyValue('--mk-heatmap-delay')).toBe('0ms');
    // Oldest first along the diagonal, 8 ms a step (the latest day of 53 weeks lands at 456 ms).
    expect(cells[8]!.style.getPropertyValue('--mk-heatmap-delay')).toBe('16ms');
    expect(Math.max(...cells.map((cell) => parseFloat(cell.style.getPropertyValue('--mk-heatmap-delay'))))).toBe(456);
    instance.destroy();
    vi.restoreAllMocks();
  });

  test('reduced motion: no entrance', () => {
    media.reduced = true;
    const root = mount('<div class="mk-heatmap-chart"></div>').firstElementChild as HTMLElement;
    const instance = createHeatmapChart(root, { end: '2026-10-31', weeks: 4 });
    expect(root.querySelector('[data-mk-part="cells"]')!.hasAttribute('data-mk-enter')).toBe(false);
    expect(root.querySelector<SVGRectElement>('[data-mk-part="cells"] rect')!.style.getPropertyValue('--mk-heatmap-delay')).toBe('');
    instance.destroy();
  });
});
