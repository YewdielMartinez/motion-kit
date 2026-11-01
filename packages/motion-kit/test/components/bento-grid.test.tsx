import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import { createBentoGrid, type BentoGridInstance } from '../../src/components/bento-grid/engine';
import { BentoGrid } from '../../src/components/bento-grid/react';
import { defineBentoGrid, type MkBentoGridElement } from '../../src/components/bento-grid/element';

const instances: BentoGridInstance[] = [];
const host = () => { const root = document.createElement('div'); root.innerHTML = '<article data-mk-bento-item="a" data-mk-category="work" data-mk-col-span="2" style="color:red"><button>A</button></article><article data-mk-bento-item="b" data-mk-category="play"><button>B</button></article><article data-mk-bento-item="c" data-mk-category="work play"><button>C</button></article>'; document.body.append(root); return root; };
const create = (root: HTMLElement, options: Parameters<typeof createBentoGrid>[1] = {}) => { const instance = createBentoGrid(root, options); instances.push(instance); return instance; };
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); media.reduced = false; });

describe('bento grid', () => {
  test('filter changes visibility and focus immediately, with an explicit empty state', () => {
    const root = host(); const onChange = vi.fn(); const grid = create(root, { onChange });
    root.querySelector('button')!.focus();
    grid.setFilter('play');
    expect(grid.keys).toEqual(['b', 'c']);
    expect(root.children[0].hasAttribute('hidden')).toBe(true);
    expect((root.children[0] as HTMLElement).inert).toBe(true);
    expect(document.activeElement).toBe(root);
    expect(onChange).toHaveBeenLastCalledWith(['b', 'c']);
    grid.setFilter('none');
    expect(root.hasAttribute('data-mk-empty')).toBe(true);
    grid.setFilter(null);
    expect(grid.keys).toEqual(['a', 'b', 'c']);
  });
  test('reorders existing nodes, adds authored items transactionally, and clamps spans to responsive columns', () => {
    const root = host(); Object.defineProperty(root, 'clientWidth', { configurable: true, value: 360 });
    const first = root.children[0]; const grid = create(root, { columns: 3 });
    expect(root.style.getPropertyValue('--mk-bento-columns')).toBe('2');
    grid.reorder(['c', 'c', 'unknown', 'a']);
    expect(grid.keys).toEqual(['c', 'a', 'b']);
    expect(root.children[1]).toBe(first);
    grid.mutate(() => { const item = document.createElement('article'); item.dataset.mkBentoItem = 'd'; item.dataset.mkColSpan = '9'; root.append(item); });
    expect(grid.keys).toEqual(['c', 'a', 'b', 'd']);
    expect((root.lastElementChild as HTMLElement).style.getPropertyValue('--mk-bento-col-span')).toBe('2');
  });
  test('option changes retain the current filter; destroy restores authored order/styles and stops observing', () => {
    const root = host(); const before = root.outerHTML; const first = root.firstChild;
    const grid = create(root);
    grid.setFilter('play'); grid.setOptions({ gap: 20 });
    expect(grid.filter).toBe('play');
    expect(root.style.getPropertyValue('--mk-bento-gap')).toBe('20px');
    grid.reorder(['c', 'b', 'a']); grid.destroy();
    expect(root.outerHTML).toBe(before);
    expect(root.firstChild).toBe(first);
    grid.setFilter('none');
    expect(root.outerHTML).toBe(before);
  });
  test('category-only authored changes refresh an active filter under reduced motion', async () => {
    const root = host(); const grid = create(root, { filter: 'work' });
    const item = root.querySelector<HTMLElement>('[data-mk-bento-item=a]')!;
    expect(item.hidden).toBe(false);
    item.dataset.mkCategory = 'play';
    await vi.waitFor(() => expect(item.hidden).toBe(true));
    expect(item.inert).toBe(true);
    expect(grid.keys).toEqual(['c']);
    item.dataset.mkCategory = 'work';
    await vi.waitFor(() => expect(item.hidden).toBe(false));
    expect(item.inert).toBe(false);
    expect(grid.keys).toEqual(['a', 'c']);
  });
  test('motion can be interrupted, reordered controls keep focus, and an active press leaves no styles after destroy', () => {
    media.reduced = false;
    const root = host(); const before = root.outerHTML;
    const grid = create(root);
    const button = root.querySelector<HTMLButtonElement>('button')!;
    button.focus(); button.click(); grid.reorder(['c', 'a', 'b']);
    expect(document.activeElement).toBe(button);
    grid.setFilter('play'); grid.setFilter(null); grid.destroy();
    expect(root.outerHTML).toBe(before);
  });
  test('React children stay authored and update; element attribute changes do not recreate or lose state', async () => {
    const view = render(<BentoGrid><article data-mk-bento-item="a">First</article></BentoGrid>);
    view.rerender(<BentoGrid><article data-mk-bento-item="a">First updated</article><article data-mk-bento-item="b">Second</article></BentoGrid>);
    await vi.waitFor(() => expect(view.container.querySelector('[data-mk-bento-item=b]')?.getAttribute('aria-hidden')).toBe('false'));
    expect(view.container.textContent).toContain('First updated');
    defineBentoGrid();
    const element = document.createElement('mk-bento-grid') as MkBentoGridElement;
    element.innerHTML = '<div data-mk-bento-item="a" data-mk-category="work">A</div><div data-mk-bento-item="b" data-mk-category="play">B</div>';
    document.body.append(element); const engine = element.instance;
    element.setFilter('play'); element.setAttribute('gap', '18');
    expect(element.instance).toBe(engine);
    expect(element.filter).toBe('play');
    expect(element.keys).toEqual(['b']); element.remove();
  });
});
