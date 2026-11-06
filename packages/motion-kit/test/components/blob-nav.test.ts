import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createBlobNav, type BlobNavChangeDetail } from '../../src/components/blob-nav/engine';

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const LINKS = '<nav class="mk-blob-nav"><a href="/a">Uno</a><a href="/b">Dos</a><a href="/c">Tres</a></nav>';
const BUTTONS = '<div class="mk-blob-nav"><button>Uno</button><button>Dos</button><button disabled>Tres</button><button>Cuatro</button></div>';
const setup = (html = LINKS) => mount(html).firstElementChild as HTMLElement;
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const current = (items: HTMLElement[]) => items.map((el) => el.getAttribute('aria-current'));
const selected = (items: HTMLElement[]) => items.map((el) => el.getAttribute('aria-selected'));

describe('blob-nav', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = setup();
      const before = root.outerHTML;
      const instance = createBlobNav(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('destroy() restores tabs markup and options colours too', () => {
    media.reduced = true;
    const root = setup(BUTTONS);
    const before = root.outerHTML;
    const instance = createBlobNav(root, { mode: 'tabs', blobColor: '#f00', height: 48, initialActive: 1 });
    expect(root.style.getPropertyValue('--mk-blob-nav-blob')).toBe('#f00');
    expect(root.style.getPropertyValue('--mk-blob-nav-height')).toBe('48px');
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('uses the links as items, marks the first one current and sets a name', () => {
    const root = setup();
    const nav = createBlobNav(root);
    expect(nav.items).toHaveLength(3);
    expect(nav.index).toBe(0);
    expect(current(nav.items)).toEqual(['page', null, null]);
    expect(root.getAttribute('aria-label')).toBe('Principal');
    expect(root.getAttribute('data-mk-mode')).toBe('nav');
    expect(nav.items[0]!.hasAttribute('data-mk-active')).toBe(true);
    expect(root.querySelector('[data-mk-blob-nav-layer]')).not.toBeNull();
  });

  test('a non-nav root gets role navigation; an authored name is kept', () => {
    const root = setup('<div class="mk-blob-nav" aria-label="Mio"><a href="/a">Uno</a></div>');
    createBlobNav(root);
    expect(root.getAttribute('role')).toBe('navigation');
    expect(root.getAttribute('aria-label')).toBe('Mio');
  });

  test('respects an authored aria-current as the initial item', () => {
    const root = setup('<nav class="mk-blob-nav"><a href="/a">Uno</a><a href="/b" aria-current="page">Dos</a></nav>');
    const nav = createBlobNav(root);
    expect(nav.index).toBe(1);
  });

  test('initialActive wins and is clamped to the items', () => {
    expect(createBlobNav(setup(), { initialActive: 2 }).index).toBe(2);
    expect(createBlobNav(setup(), { initialActive: 99 }).index).toBe(2);
    expect(createBlobNav(setup(), { initialActive: -4 }).index).toBe(0);
  });

  test('builds links and buttons from options.items', () => {
    const root = setup('<nav class="mk-blob-nav"></nav>');
    const nav = createBlobNav(root, { items: [{ label: 'Inicio', href: '/' }, { label: 'Ajustes' }] });
    expect(nav.items.map((el) => el.localName)).toEqual(['a', 'button']);
    expect(nav.items[0]!.getAttribute('href')).toBe('/');
    expect(nav.items[1]!.getAttribute('type')).toBe('button');
    expect(current(nav.items)).toEqual(['page', null]);
    nav.destroy();
    expect(root.querySelectorAll('a, button')).toHaveLength(0);
  });

  test('without items it is inert and does not throw', () => {
    const root = setup('<nav class="mk-blob-nav"></nav>');
    const nav = createBlobNav(root);
    expect(nav.index).toBe(-1);
    expect(nav.items).toEqual([]);
    expect(() => {
      nav.select(1);
      nav.destroy();
    }).not.toThrow();
    expect(createBlobNav(null).index).toBe(-1);
  });

  test('select(index) moves aria-current silently by default', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const seen: unknown[] = [];
    root.addEventListener('mk:change', (e) => seen.push(e));
    const nav = createBlobNav(root, { onChange });
    nav.select(2);
    expect(nav.index).toBe(2);
    expect(current(nav.items)).toEqual([null, null, 'page']);
    expect(onChange).not.toHaveBeenCalled();
    expect(seen).toHaveLength(0);
  });

  test('select(index, true) notifies with the item and fires mk:change', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const details: BlobNavChangeDetail[] = [];
    root.addEventListener('mk:change', (e) => details.push((e as CustomEvent<BlobNavChangeDetail>).detail));
    const nav = createBlobNav(root, { onChange });
    nav.select(1, true);
    expect(onChange).toHaveBeenCalledWith(1, { label: 'Dos', href: '/b' });
    expect(details).toHaveLength(1);
    expect(details[0]!.index).toBe(1);
    expect(details[0]!.element).toBe(nav.items[1]);
    expect(details[0]!.originalEvent).toBeUndefined();
  });

  test('selecting the current item or an invalid index does nothing', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const nav = createBlobNav(root, { onChange });
    nav.select(0, true);
    nav.select(7, true);
    nav.select(-1, true);
    expect(nav.index).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('clicking an item chooses it, passes the click and lets preventDefault stop navigation', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    root.addEventListener('mk:change', (e) => (e as CustomEvent<BlobNavChangeDetail>).detail.originalEvent?.preventDefault());
    const nav = createBlobNav(root, { onChange });
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    nav.items[2]!.dispatchEvent(click);
    expect(nav.index).toBe(2);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(click.defaultPrevented).toBe(true);
    expect(current(nav.items)).toEqual([null, null, 'page']);
  });

  test('a disabled item cannot be chosen by click or select, and a disabled start is skipped', () => {
    media.reduced = true;
    const root = setup(BUTTONS);
    const onChange = vi.fn();
    const nav = createBlobNav(root, { onChange, initialActive: 2 });
    expect(nav.index).toBe(0);
    nav.items[2]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    nav.select(2, true);
    expect(nav.index).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('tabs mode: roles, aria-selected and roving tabindex follow the selection', () => {
    media.reduced = true;
    const root = setup(BUTTONS);
    const nav = createBlobNav(root, { mode: 'tabs' });
    expect(root.getAttribute('role')).toBe('tablist');
    expect(root.getAttribute('aria-label')).toBe('Secciones');
    expect(nav.items.every((el) => el.getAttribute('role') === 'tab')).toBe(true);
    expect(selected(nav.items)).toEqual(['true', 'false', 'false', 'false']);
    expect(nav.items.map((el) => el.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
    nav.select(3);
    expect(selected(nav.items)).toEqual(['false', 'false', 'false', 'true']);
    expect(nav.items.map((el) => el.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1', '0']);
    expect(nav.items.some((el) => el.hasAttribute('aria-current'))).toBe(false);
  });

  test('tabs mode: arrows choose the next enabled tab (skipping disabled) and wrap; Home and End jump', () => {
    media.reduced = true;
    const root = setup(BUTTONS);
    const onChange = vi.fn();
    const nav = createBlobNav(root, { mode: 'tabs', onChange });
    nav.items[0]!.focus();
    key(nav.items[0]!, 'ArrowRight');
    expect(nav.index).toBe(1);
    expect(document.activeElement).toBe(nav.items[1]);
    key(nav.items[1]!, 'ArrowRight');
    expect(nav.index).toBe(3);
    key(nav.items[3]!, 'ArrowRight');
    expect(nav.index).toBe(0);
    key(nav.items[0]!, 'ArrowLeft');
    expect(nav.index).toBe(3);
    key(nav.items[3]!, 'Home');
    expect(nav.index).toBe(0);
    key(nav.items[0]!, 'End');
    expect(nav.index).toBe(3);
    expect(onChange).toHaveBeenCalledTimes(6);
  });

  test('nav mode: arrows only move focus, they do not choose', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const nav = createBlobNav(root, { onChange });
    nav.items[0]!.focus();
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    nav.items[0]!.dispatchEvent(event);
    expect(document.activeElement).toBe(nav.items[1]);
    expect(event.defaultPrevented).toBe(true);
    expect(nav.index).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a custom element item (not link or button) is chosen by Enter and Space', () => {
    media.reduced = true;
    const root = setup('<div class="mk-blob-nav"><span data-mk-blob-nav-item tabindex="0">Uno</span><span data-mk-blob-nav-item tabindex="0">Dos</span></div>');
    const nav = createBlobNav(root, { mode: 'tabs' });
    nav.items[1]!.focus();
    key(nav.items[1]!, 'Enter');
    expect(nav.index).toBe(1);
    nav.items[0]!.focus();
    key(nav.items[0]!, ' ');
    expect(nav.index).toBe(0);
  });

  test('animated select keeps state consistent and cleans up the droplets on destroy', () => {
    const root = setup();
    const nav = createBlobNav(root, { particleCount: 6 });
    nav.select(2);
    nav.select(1);
    expect(nav.index).toBe(1);
    expect(current(nav.items)).toEqual([null, 'page', null]);
    nav.destroy();
    expect(root.querySelector('[data-mk-blob-nav-layer]')).toBeNull();
    expect(root.querySelector('[data-mk-blob-nav-drop]')).toBeNull();
  });

  test('select after destroy does nothing', () => {
    const root = setup();
    const nav = createBlobNav(root);
    nav.destroy();
    nav.select(2, true);
    expect(nav.index).toBe(0);
  });
});

describe('BlobNav (React) without items', () => {
  test('renders an empty nav instead of throwing (plain JS, or a list still loading)', async () => {
    const { createElement } = await import('react');
    const { renderToString } = await import('react-dom/server');
    const { BlobNav } = await import('../../src/components/blob-nav/react');
    const Untyped = BlobNav as unknown as (props: Record<string, unknown>) => ReturnType<typeof BlobNav>;
    expect(() => renderToString(createElement(Untyped, {}))).not.toThrow();
  });
});
