import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import { createStickyHeader, type StickyHeaderInstance } from '../../src/components/sticky-header/engine';
import { StickyHeader } from '../../src/components/sticky-header/react';
import { defineStickyHeader, type MkStickyHeaderElement } from '../../src/components/sticky-header/element';

const instances: StickyHeaderInstance[] = [];
const fixture = () => {
  const scroller = document.createElement('div');
  const root = document.createElement('header');
  root.innerHTML = '<div data-mk-sticky-surface style="color:red"><div><h2 data-mk-sticky-title style="font-weight:500">Workspace</h2><p data-mk-sticky-subtitle>Recent files</p></div><button type="button">New file</button></div>';
  scroller.append(root); document.body.append(scroller); return { scroller, root };
};
const create = (root: HTMLElement, options: Parameters<typeof createStickyHeader>[1] = {}) => { const instance = createStickyHeader(root, options); instances.push(instance); return instance; };
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); media.reduced = false; });

describe('sticky header', () => {
  test('compacts continuously in its own scroller while preserving the expanded layout slot', () => {
    const { root, scroller } = fixture(); const changed = vi.fn();
    const header = create(root, { scroller, threshold: 0, range: 100, expandedHeight: 104, compactHeight: 64, onChange: changed });
    const surface = root.querySelector<HTMLElement>('[data-mk-sticky-surface]')!;
    scroller.scrollTop = 50; header.update();
    expect(header.progress).toBe(.5);
    expect(surface.style.height).toBe('84px');
    expect(root.style.getPropertyValue('--mk-sticky-expanded-height')).toBe('104px');
    scroller.scrollTop = 100; header.update();
    expect(header.compact).toBe(true);
    expect(surface.style.height).toBe('64px');
    expect(root.querySelector<HTMLElement>('[data-mk-sticky-subtitle]')!.style.opacity).toBe('0');
    scroller.scrollTop = 0; header.update();
    expect(header.compact).toBe(false);
    expect(surface.style.height).toBe('104px');
    expect(changed.mock.calls.map((call) => call[0])).toEqual([true, false]);
  });
  test('updating options changes geometry, disabled motion leaves native controls usable, and rebinds its scroller', () => {
    const { root, scroller } = fixture(); const header = create(root, { scroller, range: 100, threshold: 0 });
    scroller.scrollTop = 100; header.update();
    header.setOptions({ compactHeight: 52 });
    expect(root.querySelector<HTMLElement>('[data-mk-sticky-surface]')!.style.height).toBe('52px');
    header.setOptions({ disabled: true });
    expect(header.progress).toBe(0);
    const clicked = vi.fn(); root.querySelector('button')!.addEventListener('click', clicked); root.querySelector('button')!.click();
    expect(clicked).toHaveBeenCalledOnce();
    const other = document.createElement('div'); document.body.append(other); other.scrollTop = 25;
    header.setOptions({ disabled: false, scroller: other });
    expect(header.progress).toBe(.25);
  });
  test('destroy cancels queued work and restores exact authored styles and nodes', async () => {
    const { root, scroller } = fixture(); const before = root.outerHTML; const original = root.firstChild; const changed = vi.fn();
    const header = create(root, { scroller, onChange: changed });
    scroller.scrollTop = 300; scroller.dispatchEvent(new Event('scroll'));
    header.destroy(); await new Promise((resolve) => setTimeout(resolve, 30));
    expect(root.outerHTML).toBe(before); expect(root.firstChild).toBe(original); expect(changed).not.toHaveBeenCalled();
    header.update(); expect(root.outerHTML).toBe(before);
  });
  test('interrupting geometry and an action press restores authored control styles', () => {
    media.reduced = false;
    const { root, scroller } = fixture(); const before = root.outerHTML;
    const header = create(root, { scroller });
    root.querySelector('button')!.click(); scroller.scrollTop = 200; header.update();
    scroller.scrollTop = 0; header.update(); header.destroy();
    expect(root.outerHTML).toBe(before);
  });
  test('React leaves content authored and element attributes preserve its live engine', () => {
    const view = render(<StickyHeader><h2 data-mk-sticky-title="">Authored title</h2><button type="button">Action</button></StickyHeader>);
    view.rerender(<StickyHeader><h2 data-mk-sticky-title="">Updated title</h2><button type="button">Action</button></StickyHeader>);
    expect(view.container.querySelector('[data-mk-sticky-title]')?.textContent).toBe('Updated title');
    expect(view.container.querySelectorAll('[data-mk-sticky-surface]')).toHaveLength(1);
    defineStickyHeader();
    const element = document.createElement('mk-sticky-header') as MkStickyHeaderElement;
    element.innerHTML = '<div data-mk-sticky-surface><h2 data-mk-sticky-title>Title</h2></div>';
    document.body.append(element); const engine = element.instance;
    element.setAttribute('expanded-height', '120');
    expect(element.instance).toBe(engine);
    expect(element.style.getPropertyValue('--mk-sticky-expanded-height')).toBe('120px'); element.remove();
  });
});
