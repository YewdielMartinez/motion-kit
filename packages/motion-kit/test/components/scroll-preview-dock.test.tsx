import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import { createScrollPreviewDock, type ScrollPreviewDockInstance } from '../../src/components/scroll-preview-dock/engine';
import { ScrollPreviewDock, type ScrollPreviewDockProps } from '../../src/components/scroll-preview-dock/react';
import { defineScrollPreviewDock, type MkScrollPreviewDockElement } from '../../src/components/scroll-preview-dock/element';

const instances: ScrollPreviewDockInstance[] = [];
const rect = (top: number, height: number) => ({ top, height, left: 0, width: 400, right: 400, bottom: top + height, x: 0, y: top, toJSON() {} }) as DOMRect;
const fixture = () => {
  const scroller = document.createElement('div'); document.body.append(scroller);
  Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 200 });
  Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 900 });
  scroller.getBoundingClientRect = () => rect(100, 200);
  const items = ['idea', 'shape', 'motion'].map((id, index) => {
    const section = document.createElement('section'); section.id = id; scroller.append(section);
    section.getBoundingClientRect = () => rect(100 + index * 300 - scroller.scrollTop, 300);
    return { id, section, label: id, description: `${id} preview` };
  });
  const root = document.createElement('div'); document.body.append(root);
  return { root, scroller, items };
};
const create = (root: HTMLElement, options: Parameters<typeof createScrollPreviewDock>[1] = {}) => { const instance = createScrollPreviewDock(root, options); instances.push(instance); return instance; };
beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); instances.splice(0).forEach((instance) => instance.destroy()); document.body.replaceChildren(); media.reduced = false; });

describe('scroll preview dock', () => {
  test('tracks its own container and scrolls a native link to the selected section with the requested offset', () => {
    const { root, scroller, items } = fixture(); const changed = vi.fn();
    const dock = create(root, { scroller, items, offset: 10, onChange: changed });
    expect(dock.value).toBe('idea');
    scroller.scrollTop = 310; dock.update();
    expect(dock.value).toBe('shape');
    expect(root.querySelector('a[aria-current=location]')?.getAttribute('href')).toBe('#shape');
    const link = root.querySelector<HTMLAnchorElement>('a[data-mk-section=motion]')!;
    link.focus(); link.click();
    expect(scroller.scrollTop).toBe(590);
    expect(dock.value).toBe('motion');
    expect(document.activeElement).toBe(link);
    expect(changed).toHaveBeenLastCalledWith('motion');
  });
  test('focus/hover previews do not change the tracked section; keyboard navigation skips disabled entries', () => {
    const { root, scroller, items } = fixture();
    create(root, { scroller, items: items.map((item) => ({ ...item, disabled: item.id === 'shape' })) });
    const first = root.querySelector<HTMLAnchorElement>('a[data-mk-section=idea]')!;
    first.focus(); first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const last = root.querySelector<HTMLAnchorElement>('a[data-mk-section=motion]')!;
    expect(document.activeElement).toBe(last);
    expect(root.querySelector('.mk-scroll-preview-dock__preview strong')?.textContent).toBe('motion');
    expect(root.querySelector('a[aria-current]')).toBe(first);
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(first);
    expect(root.querySelector('a[data-mk-section=shape]')?.getAttribute('aria-disabled')).toBe('true');
  });
  test('updates retain a usable focus target, and destroy restores authored DOM and cancels queued work', async () => {
    const { root, scroller, items } = fixture(); const original = document.createElement('p'); original.textContent = 'Fallback'; root.append(original);
    const before = root.outerHTML; const changed = vi.fn(); const dock = create(root, { scroller, items, onChange: changed });
    root.querySelector<HTMLAnchorElement>('a[data-mk-section=shape]')!.focus();
    dock.setOptions({ items: items.filter((item) => item.id !== 'shape') });
    expect(document.activeElement?.isConnected).toBe(true);
    expect(root.contains(document.activeElement)).toBe(true);
    scroller.scrollTop = 650; scroller.dispatchEvent(new Event('scroll'));
    dock.destroy();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(changed).not.toHaveBeenCalled();
    expect(root.outerHTML).toBe(before);
    expect(root.firstChild).toBe(original);
  });
  test('updating one dock preserves focus inside another independent dock', () => {
    const first = fixture(); const second = fixture();
    create(first.root, { scroller: first.scroller, items: first.items });
    const other = create(second.root, { scroller: second.scroller, items: second.items });
    const focused = first.root.querySelector<HTMLAnchorElement>('a[data-mk-section=shape]')!;
    focused.focus();
    other.setOptions({ label: 'Updated section navigation' });
    expect(document.activeElement).toBe(focused);
    expect(first.root.contains(document.activeElement)).toBe(true);
  });
  test('React filters engine-owned children and custom element options update without replacing the engine', () => {
    const { scroller, items } = fixture();
    const view = render(createElement(ScrollPreviewDock, { items, scroller, children: 'Ignored', dangerouslySetInnerHTML: { __html: '<p>Unsafe</p>' } } as unknown as ScrollPreviewDockProps));
    expect(view.container.querySelectorAll('a')).toHaveLength(3);
    expect(view.container.textContent).not.toContain('Unsafe');
    expect(view.container.textContent).not.toContain('Ignored');
    defineScrollPreviewDock();
    const element = document.createElement('mk-scroll-preview-dock') as MkScrollPreviewDockElement;
    document.body.append(element); const engine = element.instance;
    element.setOptions({ items, scroller });
    element.setAttribute('label', 'Section navigator');
    expect(element.instance).toBe(engine);
    expect(element.querySelectorAll('a')).toHaveLength(3);
    expect(element.querySelector('nav')?.getAttribute('aria-label')).toBe('Section navigator'); element.remove();
  });
});
