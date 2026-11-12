import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { clean, mount } from '../helpers';
import { media } from '../setup';
import { createContextMenu } from '../../src/components/context-menu/engine';
import { ContextMenu } from '../../src/components/context-menu/react';
import { createDrawer } from '../../src/components/drawer/engine';
import { Drawer } from '../../src/components/drawer/react';
import { createHoverCard } from '../../src/components/hover-card/engine';
import { createLinkPreview, safeHref, safeImage } from '../../src/components/link-preview/engine';
import { LinkPreview } from '../../src/components/link-preview/react';

const rect = (box: Partial<DOMRect>) => () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {}, ...box }) as DOMRect;
const wait = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));

beforeEach(() => { media.reduced = true; });
afterEach(() => { cleanup(); document.body.innerHTML = ''; document.documentElement.removeAttribute('style'); media.reduced = false; vi.useRealTimers(); });

const contextMarkup = `<section>
  <div data-mk-context-trigger><button type="button">Report.pdf</button><input aria-label="Rename"></div>
  <dialog data-mk-context-menu class="mk-dialog mk-menu" aria-label="File">
    <button data-mk-item data-mk-value="open">Open</button>
    <hr data-mk-separator>
    <button data-mk-item data-mk-value="delete" aria-disabled="true">Delete</button>
    <button data-mk-item data-mk-value="share">Share</button>
  </dialog>
</section>`;
const contextSetup = () => {
  const root = mount(contextMarkup).firstElementChild as HTMLElement;
  const dialog = root.querySelector('dialog')!;
  dialog.getBoundingClientRect = rect({ width: 200, height: 300 });
  return { root, dialog, trigger: root.querySelector<HTMLElement>('[data-mk-context-trigger]')!, tile: root.querySelector('button')!, input: root.querySelector('input')! };
};
const rightClick = (target: Element, x: number, y: number) => {
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 });
  target.dispatchEvent(event);
  return event;
};

describe('context-menu', () => {
  test('a right click opens at the pointer, kept inside the viewport, and returns focus on close', () => {
    const { root, dialog, trigger } = contextSetup();
    const before = clean(root.outerHTML);
    const changes: boolean[] = [];
    const menu = createContextMenu(root, { onOpenChange: (open) => changes.push(open) });
    expect(trigger.getAttribute('tabindex')).toBe('0');
    expect(rightClick(trigger, 1000, 700).defaultPrevented).toBe(true);
    expect(menu.isOpen).toBe(true);
    // 1024 × 768 viewport, 200 × 300 menu: no room below the pointer, so above it; clamped 8 px from the right (the anchor's edge margin).
    expect(dialog.style.top).toBe('392px');
    expect(dialog.style.left).toBe('816px');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toBe('Open');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(menu.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(changes).toEqual([true, false]);
    menu.destroy();
    expect(clean(root.outerHTML)).toBe(before);
  });

  test('Shift+F10 opens beside the focused element; arrows skip disabled items and selection returns focus', () => {
    const { root, tile } = contextSetup();
    const selected: string[] = [];
    const menu = createContextMenu(root, { onSelect: (value) => selected.push(value) });
    tile.focus();
    fireEvent.keyDown(tile, { key: 'F10', shiftKey: true });
    expect(menu.isOpen).toBe(true);
    const open = document.activeElement as HTMLElement;
    expect(open.textContent).toBe('Open');
    fireEvent.keyDown(open, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toBe('Share');
    root.querySelector<HTMLElement>('[data-mk-value="delete"]')!.click();
    expect(menu.isOpen).toBe(true);
    expect(selected).toEqual([]);
    (document.activeElement as HTMLElement).click();
    expect(selected).toEqual(['share']);
    expect(menu.isOpen).toBe(false);
    expect(document.activeElement).toBe(tile);
    menu.destroy();
  });

  test('editable descendants keep the native menu unless overridden; the Menu key opens too', () => {
    const { root, input, tile } = contextSetup();
    const menu = createContextMenu(root);
    expect(rightClick(input, 20, 20).defaultPrevented).toBe(false);
    expect(menu.isOpen).toBe(false);
    tile.focus();
    fireEvent.keyDown(tile, { key: 'ContextMenu' });
    expect(menu.isOpen).toBe(true);
    menu.close();
    menu.destroy();
    const override = createContextMenu(root, { overrideEditable: true });
    expect(rightClick(input, 20, 20).defaultPrevented).toBe(true);
    expect(override.isOpen).toBe(true);
    override.destroy();
    expect(override.isOpen).toBe(false);
  });

  test('a touch long press opens it; moving away cancels', () => {
    vi.useFakeTimers();
    const { root, trigger } = contextSetup();
    const menu = createContextMenu(root, { longPress: 500 });
    fireEvent.pointerDown(trigger, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerMove(trigger, { pointerType: 'touch', clientX: 40, clientY: 10 });
    vi.advanceTimersByTime(600);
    expect(menu.isOpen).toBe(false);
    fireEvent.pointerDown(trigger, { pointerType: 'touch', clientX: 10, clientY: 10 });
    vi.advanceTimersByTime(499);
    expect(menu.isOpen).toBe(false);
    vi.advanceTimersByTime(1);
    expect(menu.isOpen).toBe(true);
    menu.destroy();
  });

  test('React keeps children and items framework-owned and calls the latest onSelect', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const items = (
      <>
        <ContextMenu.Item value="copy">Copy</ContextMenu.Item>
        <ContextMenu.Separator />
        <ContextMenu.Item value="remove" disabled>
          Remove
        </ContextMenu.Item>
      </>
    );
    const view = render(<ContextMenu menu={items} onSelect={first} label="Card actions"><p>Card body</p></ContextMenu>);
    view.rerender(<ContextMenu menu={items} onSelect={latest} label="Card actions"><p>Card body updated</p></ContextMenu>);
    const area = view.container.querySelector<HTMLElement>('.mk-context-menu')!;
    rightClick(view.getByText('Card body updated'), 50, 50);
    expect(area.getAttribute('aria-expanded')).toBe('true');
    view.getByText('Copy').click();
    expect(latest).toHaveBeenCalledWith('copy', expect.any(HTMLElement));
    expect(first).not.toHaveBeenCalled();
    view.unmount();
  });
});

describe('drawer', () => {
  const setup = () => {
    const host = mount('<button id="opener">Filters</button><dialog class="mk-dialog"><header data-mk-part="header"><h2 data-mk-part="title">Filters</h2><button data-mk-part="close">Close</button></header><div data-mk-part="body"><input aria-label="Search"></div></dialog>');
    return { host, dialog: host.querySelector('dialog')!, opener: host.querySelector<HTMLButtonElement>('#opener')! };
  };

  test.each(['left', 'right', 'bottom'] as const)('%s drawer opens, locks scroll, closes to its opener and cleans up', (side) => {
    const { dialog, opener } = setup();
    const before = clean(dialog.outerHTML);
    const drawer = createDrawer(dialog, { side });
    expect(dialog.dataset.mkDrawer).toBe(side);
    expect(dialog.dataset.mkVariant).toBe(side === 'bottom' ? 'sheet' : 'drawer');
    opener.focus();
    drawer.open(opener);
    expect(drawer.isOpen).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(dialog.querySelector('input'));
    expect(dialog.getAttribute('aria-labelledby')).toBe(dialog.querySelector('h2')!.id);
    dialog.querySelector<HTMLButtonElement>('[data-mk-part="close"]')!.click();
    expect(drawer.isOpen).toBe(false);
    expect(document.activeElement).toBe(opener);
    expect(document.documentElement.style.overflow).toBe('');
    drawer.open(opener);
    drawer.destroy();
    expect(drawer.isOpen).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
    expect(clean(dialog.outerHTML)).toBe(before);
  });

  test('a non-modal drawer leaves the page scroll alone', () => {
    const { dialog, opener } = setup();
    const drawer = createDrawer(dialog, { side: 'left', modal: false });
    drawer.open(opener);
    expect(document.documentElement.style.overflow).toBe('');
    drawer.destroy();
  });

  test('React drawer follows trigger, side and close', () => {
    const changes: boolean[] = [];
    const view = render(
      <Drawer.Root side="left" onOpenChange={(open) => changes.push(open)}>
        <Drawer.Trigger>Open filters</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.Close />
          </Drawer.Header>
          <Drawer.Body>Body</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>,
    );
    const dialog = view.container.querySelector('dialog')!;
    expect(dialog.dataset.mkDrawer).toBe('left');
    act(() => view.getByText('Open filters').click());
    expect(dialog.hasAttribute('open')).toBe(true);
    act(() => view.getByLabelText('Cerrar').click());
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(view.getByText('Open filters'));
    view.rerender(
      <Drawer.Root side="right">
        <Drawer.Trigger>Open filters</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Body>Body</Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>,
    );
    expect(dialog.dataset.mkDrawer).toBe('right');
    expect(changes).toEqual([true, false]);
    view.unmount();
  });
});

describe('hover-card placement', () => {
  const setup = () => {
    const root = mount('<div><button data-mk-hover-trigger>Preview</button><section data-mk-hover-panel hidden><a href="#more">More</a></section></div>').firstElementChild as HTMLElement;
    const panel = root.querySelector<HTMLElement>('section')!;
    panel.getBoundingClientRect = rect({ width: 300, height: 200 });
    return { root, panel, trigger: root.querySelector('button')! };
  };

  test('flips below when there is no room above and shifts away from the right edge', async () => {
    const { root, trigger } = setup();
    const before = root.outerHTML;
    root.getBoundingClientRect = rect({ top: 10, bottom: 40, left: 900, right: 1000, width: 100, height: 30 });
    const card = createHoverCard(root, { placement: 'top' });
    fireEvent.keyDown(document, { key: 'Tab' });
    trigger.focus();
    expect(card.isOpen).toBe(true);
    expect(root.dataset.mkSide).toBe('bottom');
    // 1024 − 12 − 300 − 900
    expect(root.style.getPropertyValue('--mk-hover-shift')).toBe('-188px');
    expect(root.dataset.mkInput).toBe('keyboard');
    root.getBoundingClientRect = rect({ top: 500, bottom: 530, left: 40, right: 140, width: 100, height: 30 });
    window.dispatchEvent(new Event('resize'));
    await wait();
    expect(root.dataset.mkSide).toBe('top');
    expect(root.style.getPropertyValue('--mk-hover-shift')).toBe('');
    card.destroy();
    window.dispatchEvent(new Event('resize'));
    await wait();
    expect(root.outerHTML).toBe(before);
  });

  test('a preferred bottom side flips up near the bottom edge; pointer opening is marked', () => {
    vi.useFakeTimers();
    const { root } = setup();
    root.getBoundingClientRect = rect({ top: 700, bottom: 730, left: 4, right: 104, width: 100, height: 30 });
    const card = createHoverCard(root, { placement: 'bottom', openDelay: 0 });
    fireEvent.pointerEnter(root);
    vi.advanceTimersByTime(1);
    expect(card.isOpen).toBe(true);
    expect(root.dataset.mkSide).toBe('top');
    expect(root.dataset.mkInput).toBe('pointer');
    // Left edge: 12 − 4
    expect(root.style.getPropertyValue('--mk-hover-shift')).toBe('8px');
    card.destroy();
  });
});

describe('link-preview', () => {
  test('safe links and images only', () => {
    expect(safeHref('https://example.com/a')).toBe('https://example.com/a');
    expect(safeHref('/docs?q=1')).toBe('/docs?q=1');
    expect(safeHref('java\nscript:alert(1)')).toBeNull();
    expect(safeHref(' JavaScript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,<script>x</script>')).toBeNull();
    expect(safeHref('mailto:a@b.c')).toBeNull();
    expect(safeImage('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
    expect(safeImage('javascript:alert(1)')).toBeNull();
  });

  test('renders a text-only card around a real link, falls back when the image fails and cleans up', () => {
    const root = mount('<div class="mk-link-preview"></div>').firstElementChild as HTMLElement;
    const preview = createLinkPreview(root, { url: 'https://www.example.com/guide', title: '<b>Guide</b>', description: 'Curves & timing', image: '/thumb.png', siteName: 'Kit' });
    const card = root.querySelector('a[data-mk-link-card]')!;
    expect(card.getAttribute('href')).toBe('https://www.example.com/guide');
    expect(root.querySelector('b')).toBeNull();
    expect(root.querySelector('[data-mk-part="title"]')!.textContent).toBe('<b>Guide</b>');
    expect(root.querySelector('[data-mk-part="site"]')!.textContent).toBe('Kit · example.com');
    expect(card.getAttribute('aria-labelledby')).toBe(root.querySelector('[data-mk-part="title"]')!.id);
    const img = root.querySelector('img')!;
    fireEvent.error(img);
    expect(img.hidden).toBe(true);
    expect(root.dataset.mkImage).toBe('error');
    preview.destroy();
    expect(root.innerHTML).toBe('');
    expect(root.hasAttribute('data-mk-image')).toBe(false);
    fireEvent.error(img);
    expect(root.hasAttribute('data-mk-image')).toBe(false);
  });

  test('a refused URL leaves a card without a link; the hover variant composes the hover card', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const unsafe = createLinkPreview(root, { url: 'javascript:alert(1)', title: 'Nope' });
    expect(unsafe.href).toBeNull();
    expect(root.querySelector('a')).toBeNull();
    expect(root.querySelector('[data-mk-link-card]')!.tagName).toBe('SPAN');
    unsafe.destroy();
    const hover = mount('<span class="mk-link-preview"></span>').firstElementChild as HTMLElement;
    const before = hover.outerHTML;
    const preview = createLinkPreview(hover, { url: '/docs', title: 'Docs', variant: 'hover', label: 'read the docs' });
    const trigger = hover.querySelector<HTMLAnchorElement>('a[data-mk-hover-trigger]')!;
    expect(trigger.textContent).toBe('read the docs');
    expect(hover.classList.contains('mk-hover-card')).toBe(true);
    trigger.focus();
    expect(preview.hoverCard!.isOpen).toBe(true);
    expect(hover.querySelector<HTMLElement>('[data-mk-hover-panel]')!.hidden).toBe(false);
    preview.destroy();
    expect(hover.outerHTML).toBe(before);
  });

  test('React updates metadata, refuses unsafe links and swaps a failed image for the initial', () => {
    const view = render(<LinkPreview url="https://example.com" title="First" image="/a.png" />);
    view.rerender(<LinkPreview url="https://example.com" title="Second" image="/a.png" />);
    expect(view.getByText('Second')).toBeTruthy();
    fireEvent.error(view.container.querySelector('img')!);
    expect(view.container.querySelector('img')).toBeNull();
    expect(view.container.querySelector('[data-mk-part="fallback"]')!.textContent).toBe('E');
    view.rerender(<LinkPreview url="data:text/html,hi" title="Second" />);
    expect(view.container.querySelector('a')).toBeNull();
    view.rerender(<LinkPreview url="/docs" title="Docs" variant="hover" />);
    const trigger = view.container.querySelector<HTMLAnchorElement>('[data-mk-hover-trigger]')!;
    act(() => trigger.focus());
    expect(view.container.querySelector<HTMLElement>('[data-mk-hover-panel]')!.hidden).toBe(false);
    view.unmount();
  });
});
