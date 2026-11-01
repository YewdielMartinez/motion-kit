import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { gsap } from '../../src/core/gsap';
import { createSankeyChart } from '../../src/components/sankey-chart/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const nodes = [
  { id: 'web', label: 'Web' },
  { id: 'tienda', label: 'Tienda' },
  { id: 'carrito', label: 'Carrito' },
  { id: 'compra', label: 'Compra' },
  { id: 'fuera', label: 'Abandono' },
];
const links = [
  { source: 'web', target: 'carrito', value: 60 },
  { source: 'tienda', target: 'carrito', value: 40 },
  { source: 'carrito', target: 'compra', value: 70 },
  { source: 'carrito', target: 'fuera', value: 30 },
  { source: 'web', target: 'nadie', value: 5 },
];
const host = () => mount('<div class="mk-sankey-chart"></div>').firstElementChild as HTMLElement;
const finish = () => {
  for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
};
const box = (rect: Element) => ({ x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y')), h: Number(rect.getAttribute('height')) });

describe('sankey chart', () => {
  for (const reduced of [false, true]) {
    test(`nodes in columns, a band per flow, a table; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const instance = createSankeyChart(root, { nodes, links, label: 'Embudo' });
      finish();
      // The flow to an unknown node is left out.
      expect(root.querySelectorAll('[data-mk-part="links"] path')).toHaveLength(4);
      expect([...root.querySelectorAll('tbody tr')].map((row) => row.textContent)).toEqual(['Web → Carrito60', 'Tienda → Carrito40', 'Carrito → Compra70', 'Carrito → Abandono30']);
      expect(root.querySelector('[data-mk-chart-legend]')!.hasAttribute('hidden')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('columns follow depth; a node is as tall as what flows through it', () => {
    media.reduced = true;
    const root = host();
    createSankeyChart(root, { nodes, links, height: 320 });
    const rects = [...root.querySelectorAll('[data-mk-node]')].map(box);
    expect(rects[0]!.x).toBe(rects[1]!.x);
    expect(rects[2]!.x).toBeGreaterThan(rects[0]!.x);
    expect(rects[3]!.x).toBe(rects[4]!.x);
    expect(rects[3]!.x).toBeGreaterThan(rects[2]!.x);
    // Carrito carries 100, Compra 70.
    expect(rects[3]!.h / rects[2]!.h).toBeCloseTo(0.7, 1);
  });

  test('a flow chosen lights up, the rest dim, the tooltip says from where to where; arrows walk the flows', () => {
    media.reduced = true;
    const root = host();
    const onSelect = vi.fn();
    const chart = createSankeyChart(root, { nodes, links, onSelect });
    chart.select(2);
    const bands = [...root.querySelectorAll('[data-mk-part="links"] path')];
    expect(bands[2]!.hasAttribute('data-mk-on')).toBe(true);
    expect(bands[0]!.hasAttribute('data-mk-dim')).toBe(true);
    expect(root.querySelector('[data-mk-chart-tooltip] strong')!.textContent).toBe('Carrito → Compra');
    expect(onSelect).toHaveBeenCalledWith(2);
    const svg = root.querySelector('svg')!;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(chart.selected).toBe(3);
  });

  test('new values glide the same nodes and bands', () => {
    const root = host();
    const chart = createSankeyChart(root, { nodes, links });
    finish();
    const band = root.querySelector('[data-mk-part="links"] path')!;
    const first = band.getAttribute('d');
    chart.update({ links: links.map((link, i) => (i === 0 ? { ...link, value: 120 } : link)) });
    finish();
    expect(root.querySelector('[data-mk-part="links"] path')!.getAttribute('d')).not.toBe(first);
  });
});
