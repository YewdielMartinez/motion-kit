import { afterEach, beforeEach, expect, test } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { media } from '../setup';
import { Chart } from '../../src/components/chart/react';
import { RadialChart } from '../../src/components/radial-chart/react';
import { AddToCart } from '../../src/components/add-to-cart/react';
import { createScrollIsland } from '../../src/components/scroll-island/engine';

beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); document.body.replaceChildren(); media.reduced = false; });

test('pill bars round both ends, expose capacity tracks and highlight keyboard selection', () => {
  const view = render(<Chart type="bar" barStyle="pill" barTrack barFill="gradient" labels={['A', 'B']} series={[{ name: 'Focus', values: [30, 60] }]} />);
  const bars = view.container.querySelectorAll<SVGPathElement>('[data-mk-part="bar"]');
  expect(bars).toHaveLength(2);
  expect((bars[0].getAttribute('d')!.match(/Q/g) ?? []).length).toBe(4);
  expect(view.container.querySelectorAll('[data-mk-part="bar-track"]')).toHaveLength(2);
  expect(bars[0].style.fill).toContain('url(');
  fireEvent.keyDown(view.container.querySelector('svg')!, { key: 'End' });
  expect(bars[1].hasAttribute('data-mk-active')).toBe(true);
  expect(view.container.querySelector('[data-mk-part="bar-value"]')?.textContent).toBe('60');
});

test('stacked pills clip all segments to the outer capsule and retain signed totals', () => {
  const view = render(<Chart type="bar" stacked barStyle="pill" labels={['A', 'B']} series={[{ name: 'One', values: [20, -10] }, { name: 'Two', values: [30, -15] }]} />);
  const bars = [...view.container.querySelectorAll('[data-mk-part="bar"]')];
  expect(bars).toHaveLength(4);
  expect(bars.every(bar => bar.hasAttribute('clip-path'))).toBe(true);
  expect(view.container.querySelector('tbody')?.textContent).toContain('-25');
});

test('smooth areas preserve exact points and both range boundaries', () => {
  const view = render(<Chart type="area" curve="smooth" labels={['A', 'B', 'C']} series={[{ name: 'Range', values: [4, 8, 6], lowerValues: [1, 3, 2] }]} />);
  expect(view.container.querySelector('[data-mk-part="line"]')?.getAttribute('d')).toContain('C');
  const area = view.container.querySelector('[data-mk-part="area"]')!.getAttribute('d')!;
  expect(area.match(/C/g)).toHaveLength(4);
  expect(area).not.toMatch(/NaN|Infinity/);
});

test('a segmented radial gauge renders separated sectors and a precise percentage', () => {
  const view = render(<RadialChart segments={18} sweep={180} thickness={26} center="percent" data={[{ label: 'Sales', value: 70.8, max: 100 }]} />);
  expect(view.container.querySelector('[data-mk-segmented]')).not.toBeNull();
  const path = view.container.querySelector('[data-mk-part="ring"]')!.getAttribute('d')!;
  expect((path.match(/M/g) ?? []).length).toBeGreaterThan(10);
  expect(view.container.querySelector('[data-mk-radial-center] strong')?.textContent).toMatch(/70[.,]8/);
  view.rerender(<RadialChart segments={0} center="value" data={[{ label: 'Sales', value: 35, max: 100 }]} />);
  expect(view.container.querySelector('[data-mk-radial-center] strong')?.textContent).toBe('35');
});

test('controlled cart count can reset without recreating the animated button', () => {
  const view = render(<><div id="cart-test"><span data-mk-cart-count>0</span></div><AddToCart target="#cart-test" count={0}><button>Add</button></AddToCart></>);
  const button = view.getByRole('button', { name: 'Add' });
  fireEvent.click(button);
  expect(view.container.querySelector('[data-mk-cart-count]')?.textContent).toBe('1');
  view.rerender(<><div id="cart-test"><span data-mk-cart-count>0</span></div><AddToCart target="#cart-test" count={4}><button>Add</button></AddToCart></>);
  fireEvent.click(button);
  expect(view.container.querySelector('[data-mk-cart-count]')?.textContent).toBe('5');
});

test('a persistent scroll island is visible immediately when its region can scroll', () => {
  const root = document.createElement('div'); document.body.append(root);
  Object.defineProperties(root, { scrollHeight: { value: 1200 }, clientHeight: { value: 300 } });
  const instance = createScrollIsland(root, { persistent: true });
  expect(document.querySelector('[data-mk-scroll-island]')?.getAttribute('data-mk-state')).toBe('bar');
  expect(root.hasAttribute('data-mk-ready')).toBe(true);
  instance.destroy();
  expect(document.querySelector('[data-mk-scroll-island]')).toBeNull();
});
