import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createResizablePanel, normaliseSizes } from '../../src/components/resizable-panel/engine';
import { ResizablePanel } from '../../src/components/resizable-panel/react';
import { createSplitView } from '../../src/components/split-view/engine';
import { SplitView } from '../../src/components/split-view/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  window.localStorage.clear();
});

const host = (html: string) => mount(html).firstElementChild as HTMLElement;
const three = '<div class="mk-resizable-panel"><aside data-label="Carpetas">a</aside><main data-label="Correo">b</main><section data-label="Vista previa" data-collapsible>c</section></div>';
const grow = (panel: Element) => Number((panel as HTMLElement).style.flex.split(' ')[0]);
/** jsdom has no layout: the panels share 1000 px. */
const sized = (root: HTMLElement) => {
  root.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 1000, bottom: 400, width: 1000, height: 400, toJSON() {} }) as DOMRect;
  return root;
};

describe('resizable panel', () => {
  test('sizes add up to 100; missing ones share what is left', () => {
    expect(normaliseSizes([30, undefined, undefined], 3)).toEqual([30, 35, 35]);
    expect(normaliseSizes([1, 3], 2)).toEqual([25, 75]);
    expect(normaliseSizes([], 4)).toEqual([25, 25, 25, 25]);
  });

  test('separators between the panels, with their values; destroy restores', () => {
    const root = host(three);
    const before = root.outerHTML;
    const panel = createResizablePanel(root, { sizes: [20, 50, 30] });
    const handles = [...root.querySelectorAll<HTMLElement>('[data-mk-resize-handle]')];
    expect(handles.length).toBe(2);
    expect(handles[0]!.previousElementSibling!.tagName).toBe('ASIDE');
    expect([handles[0]!.getAttribute('role'), handles[0]!.getAttribute('aria-orientation'), handles[0]!.getAttribute('aria-valuenow'), handles[0]!.tabIndex]).toEqual(['separator', 'vertical', '20', 0]);
    expect(handles[0]!.getAttribute('aria-controls')).toBe(root.querySelector('aside')!.id);
    expect(handles[1]!.getAttribute('aria-label')).toBe('Redimensionar Correo y Vista previa');
    expect([...root.querySelectorAll('[data-mk-panel]')].map(grow)).toEqual([20, 50, 30]);
    expect(panel.sizes).toEqual([20, 50, 30]);
    panel.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('keyboard: arrows move by the step, Home and End go to the limits, Enter shuts and opens', () => {
    const root = host(three);
    const onResizeEnd = vi.fn();
    const panel = createResizablePanel(root, { sizes: [20, 50, 30], min: 10, onResizeEnd });
    const [first, second] = [...root.querySelectorAll<HTMLElement>('[data-mk-resize-handle]')];
    fireEvent.keyDown(first!, { key: 'ArrowRight' });
    expect(panel.sizes).toEqual([25, 45, 30]);
    expect(onResizeEnd).toHaveBeenLastCalledWith([25, 45, 30]);
    fireEvent.keyDown(first!, { key: 'ArrowLeft', shiftKey: true });
    expect(panel.sizes).toEqual([10, 60, 30]);
    fireEvent.keyDown(first!, { key: 'End' });
    expect(panel.sizes).toEqual([60, 10, 30]);
    fireEvent.keyDown(second!, { key: 'Enter' });
    expect(panel.collapsed).toEqual([2]);
    expect(panel.sizes).toEqual([60, 40, 0]);
    expect(second!.getAttribute('aria-valuetext')).toBe('40 %');
    expect(root.querySelector('section')!.hasAttribute('data-mk-collapsed')).toBe(true);
    fireEvent.keyDown(second!, { key: 'Enter' });
    expect(panel.collapsed).toEqual([]);
    expect(panel.sizes).toEqual([60, 10, 30]);
  });

  test('dragging: the two panels beside it change; past a limit it gives a quarter and comes back', () => {
    const root = sized(host(three));
    const panel = createResizablePanel(root, { sizes: [20, 50, 30], min: 10 });
    const handle = root.querySelector<HTMLElement>('[data-mk-resize-handle]')!;
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 200, clientY: 50 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 300, clientY: 50 });
    expect(panel.sizes).toEqual([30, 40, 30]);
    expect(handle.hasAttribute('data-mk-dragging')).toBe(true);
    expect(root.querySelector('[data-mk-resize-bubble]')!.textContent).toBe('30 % · 40 %');
    // 70 points to the right would leave the middle at -20; it stops at 10, plus a quarter of the rest.
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 900, clientY: 50 });
    expect(panel.sizes).toEqual([67.5, 2.5, 30]);
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 900, clientY: 50 });
    expect(panel.sizes).toEqual([60, 10, 30]);
    expect(handle.hasAttribute('data-mk-dragging')).toBe(false);
  });

  test('a collapsible panel dragged well under its minimum snaps shut; buttons and double click', () => {
    const root = sized(host(three));
    const onCollapse = vi.fn();
    const panel = createResizablePanel(root, { sizes: [20, 50, 30], min: 10, handleButtons: true, onCollapse });
    const second = root.querySelectorAll<HTMLElement>('[data-mk-resize-handle]')[1]!;
    fireEvent.pointerDown(second, { button: 0, pointerId: 1, clientX: 700, clientY: 50 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 980, clientY: 50 });
    expect(panel.collapsed).toEqual([2]);
    expect(onCollapse).toHaveBeenCalledWith(2, true);
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(panel.sizes).toEqual([20, 80, 0]);
    const open = second.querySelector<HTMLButtonElement>('[data-mk-resize-button="end"]')!;
    expect(open.getAttribute('aria-label')).toBe('Abrir Vista previa');
    open.click();
    expect(panel.sizes).toEqual([20, 50, 30]);
    fireEvent.keyDown(second, { key: 'ArrowRight' });
    fireEvent.dblClick(second);
    expect(panel.sizes).toEqual([20, 50, 30]);
  });

  test('sizes are remembered under a key', () => {
    const first = createResizablePanel(host(three), { storageKey: 'layout', sizes: [20, 50, 30] });
    fireEvent.keyDown(document.querySelector<HTMLElement>('[data-mk-resize-handle]')!, { key: 'ArrowRight' });
    first.destroy();
    document.body.innerHTML = '';
    const again = createResizablePanel(host(three), { storageKey: 'layout', sizes: [20, 50, 30] });
    expect(again.sizes).toEqual([25, 45, 30]);
  });

  test('React: new sizes glide there', () => {
    const view = render(
      <ResizablePanel sizes={[30, 70]}>
        <div>a</div>
        <div>b</div>
      </ResizablePanel>,
    );
    view.rerender(
      <ResizablePanel sizes={[50, 50]}>
        <div>a</div>
        <div>b</div>
      </ResizablePanel>,
    );
    expect([...view.container.querySelectorAll('[data-mk-panel]')].map(grow)).toEqual([50, 50]);
  });
});

describe('split view', () => {
  test('two areas at a ratio; shutting a side opens the other; setRatio', () => {
    const root = host('<div class="mk-split-view"><section data-label="Bandeja">a</section><section data-label="Mensaje">b</section></div>');
    const onCollapse = vi.fn();
    const split = createSplitView(root, { ratio: 0.3, onCollapse });
    expect(split.ratio).toBe(0.3);
    expect(root.querySelectorAll('[data-mk-resize-button]').length).toBe(2);
    split.collapse('start');
    expect([split.collapsed, split.ratio]).toEqual(['start', 0]);
    expect(onCollapse).toHaveBeenLastCalledWith('start');
    split.collapse('end');
    expect([split.collapsed, split.ratio]).toEqual(['end', 1]);
    split.expand();
    expect(split.collapsed).toBeNull();
    split.setRatio(0.6);
    expect(split.ratio).toBe(0.6);
    split.destroy();
    expect(root.querySelector('[data-mk-resize-handle]')).toBeNull();
  });

  test('only two areas; React ratio', () => {
    const three = host('<div><div></div><div></div><div></div></div>');
    expect(createSplitView(three).ratio).toBe(0.5);
    expect(three.querySelector('[data-mk-resize-handle]')).toBeNull();
    const view = render(<SplitView ratio={0.4}>{[<div key="a">a</div>, <div key="b">b</div>]}</SplitView>);
    view.rerender(<SplitView ratio={0.7}>{[<div key="a">a</div>, <div key="b">b</div>]}</SplitView>);
    expect(grow(view.container.querySelector('[data-mk-panel]')!)).toBe(70);
  });
});
