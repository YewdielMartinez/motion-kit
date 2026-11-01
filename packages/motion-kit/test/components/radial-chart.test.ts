import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createRadialChart } from '../../src/components/radial-chart/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const data = [
  { label: 'Pasos', value: 7500, max: 10000 },
  { label: 'Agua', value: 4, max: 8 },
  { label: 'Sueño', value: 8, max: 8 },
];
const host = () => mount('<div class="mk-radial-chart"></div>').firstElementChild as HTMLElement;
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};

describe('radial chart', () => {
  for (const reduced of [false, true]) {
    test(`a ring per value over its track, a table; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const instance = createRadialChart(root, { data, label: 'Metas' });
      finish();
      expect(root.querySelectorAll('[data-mk-part="tracks"] path')).toHaveLength(3);
      expect([...root.querySelectorAll('[data-mk-part="ring"]')].every((ring) => ring.getAttribute('d'))).toBe(true);
      expect([...root.querySelectorAll('tbody tr')].map((row) => row.querySelector('td:last-child')!.textContent!.replace(/\s/g, ''))).toEqual(['75%', '50%', '100%']);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('a ring chosen thickens, the rest dim and the middle says its share', () => {
    media.reduced = true;
    const root = host();
    const onSelect = vi.fn();
    const chart = createRadialChart(root, { data, onSelect });
    chart.select(1);
    const rings = [...root.querySelectorAll('[data-mk-part="ring"]')];
    expect(rings[1]!.hasAttribute('data-mk-on')).toBe(true);
    expect(rings[0]!.hasAttribute('data-mk-dim')).toBe(true);
    expect(root.querySelector('[data-mk-radial-center] strong')!.textContent).toBe('4');
    expect(root.querySelector('[data-mk-radial-center] span')!.textContent).toMatch(/^Agua · 50\s?%$/);
    expect(onSelect).toHaveBeenCalledWith(1);
    chart.select(null);
    expect(root.querySelector('[data-mk-radial-center] span')!.textContent).toBe('Total');
  });

  test('a full ring stops short of closing; empty data says so', () => {
    media.reduced = true;
    const root = host();
    const chart = createRadialChart(root, { data: [{ label: 'Todo', value: 10 }] });
    expect(root.querySelector('[data-mk-part="ring"]')!.getAttribute('d')).toMatch(/A[\d.]+,[\d.]+ 0 1 1/);
    chart.update({ data: [] });
    expect(root.querySelector<HTMLElement>('[data-mk-chart-empty]')!.hidden).toBe(false);
  });
});
