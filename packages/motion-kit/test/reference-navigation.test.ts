import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { createFontCycle } from '../src/recipes/font-cycle/create-font-cycle';
import { createThumbnailNav } from '../src/recipes/thumbnail-nav/create-thumbnail-nav';
import { mount } from './helpers';
import { media } from './setup';

afterEach(() => { document.body.innerHTML = ''; media.reduced = false; });

describe('font-cycle adaptation', () => {
  test('keeps the text fallback while the optional overlay is pending or fails to load', () => {
    const button = mount('<button>Explore</button>').querySelector('button')!;
    const recipe = createFontCycle(button, { overlaySrc: '/pending-artwork.svg', duration: 0 });
    const overlay = button.querySelector<HTMLImageElement>('.mk-font-cycle__overlay')!;
    button.focus();
    expect(recipe.active).toBe(true);
    expect(button.hasAttribute('data-mk-font-overlay-ready')).toBe(false);
    fireEvent.error(overlay);
    expect(button.hasAttribute('data-mk-font-overlay-ready')).toBe(false);
    fireEvent.load(overlay);
    expect(overlay.naturalWidth).toBe(0);
    expect(button.hasAttribute('data-mk-font-overlay-ready')).toBe(false);
    recipe.destroy();
  });

  test('reveals a successfully loaded overlay and removes its load/error handlers on destroy', () => {
    const button = mount('<button>Explore</button>').querySelector('button')!;
    const before = button.outerHTML;
    const recipe = createFontCycle(button, { overlaySrc: '/owned-artwork.svg', duration: 0 });
    const overlay = button.querySelector<HTMLImageElement>('.mk-font-cycle__overlay')!;
    Object.defineProperty(overlay, 'naturalWidth', { configurable: true, value: 80 });
    fireEvent.load(overlay);
    expect(button.hasAttribute('data-mk-font-overlay-ready')).toBe(true);
    fireEvent.error(overlay);
    expect(button.hasAttribute('data-mk-font-overlay-ready')).toBe(false);
    fireEvent.load(overlay);
    expect(button.hasAttribute('data-mk-font-overlay-ready')).toBe(true);
    recipe.destroy();
    fireEvent.load(overlay);
    fireEvent.error(overlay);
    expect(button.outerHTML).toBe(before);
  });

  test('keeps a single accessible label, supports focus and preserves focus during pointer leave', () => {
    media.reduced = true;
    const host = mount('<button><strong>Hóla 👩‍💻</strong></button>');
    const button = host.querySelector('button')!;
    const original = button.firstChild;
    const recipe = createFontCycle(button, { overlaySrc: '/owned-artwork.svg', faces: [{ axes: { wght: 300 } }, { family: 'serif', axes: { wght: 900 } }] });
    expect(button.querySelector('.mk-font-cycle__accessible')!.textContent).toBe('Hóla 👩‍💻');
    expect(button.querySelector('.mk-font-cycle__visual')!.getAttribute('aria-hidden')).toBe('true');
    expect(button.querySelectorAll('.mk-font-cycle__char')).toHaveLength(6);
    button.focus();
    expect(recipe.active).toBe(true);
    fireEvent.mouseLeave(button);
    expect(recipe.active).toBe(true);
    button.blur();
    expect(recipe.active).toBe(false);
    recipe.play();
    expect(recipe.active).toBe(true);
    recipe.destroy();
    recipe.destroy();
    expect(button.innerHTML).toBe('<strong>Hóla 👩‍💻</strong>');
    expect(button.firstChild).toBe(original);
    expect(button.hasAttribute('class')).toBe(false);
    expect(button.hasAttribute('data-mk-ready')).toBe(false);
    recipe.play();
    expect(button.hasAttribute('data-mk-active')).toBe(false);
  });
});

const navMarkup = '<nav aria-label="Collections" style="margin: 2px"><a data-mk-thumbnail-item href="#campaigns" aria-current="page"><img src="/one.svg" alt="" />Campaigns</a><button data-mk-thumbnail-item disabled>Unavailable</button><button data-mk-thumbnail-item>Editorial</button><button data-mk-thumbnail-item>Portraits</button></nav>';

describe('thumbnail-nav adaptation', () => {
  test('opens from touch/click, navigates enabled items and restores trigger focus with Escape', () => {
    media.reduced = true;
    const root = mount(navMarkup).querySelector('nav')!;
    const recipe = createThumbnailNav(root);
    const trigger = root.querySelector<HTMLButtonElement>('.mk-thumbnail-nav__toggle')!;
    const panel = root.querySelector<HTMLElement>('.mk-thumbnail-nav__panel')!;
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-thumbnail-item]')];
    trigger.click();
    expect(recipe.expanded).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(items[2]!, { key: 'End' });
    expect(document.activeElement).toBe(items[3]);
    fireEvent.keyDown(items[3]!, { key: 'Escape' });
    expect(recipe.expanded).toBe(false);
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    recipe.destroy();
  });

  test('selects once, cancels navigation when vetoed, and restores original nodes and attributes', () => {
    media.reduced = true;
    const host = mount(navMarkup);
    const root = host.querySelector('nav')!;
    const originalHTML = host.innerHTML;
    const originalNodes = [...root.childNodes];
    const onSelect = vi.fn();
    const recipe = createThumbnailNav(root, { onSelect });
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-thumbnail-item]')];
    recipe.open();
    items[2]!.click();
    expect(recipe.index).toBe(2);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(2, items[2]);
    expect(root.querySelector('.mk-thumbnail-nav__label')!.textContent).toBe('Editorial');
    expect(recipe.expanded).toBe(false);
    const veto = (event: Event) => event.preventDefault();
    root.addEventListener('mk:select', veto);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    items[0]!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(recipe.index).toBe(2);
    root.removeEventListener('mk:select', veto);
    recipe.select(1);
    expect(recipe.index).toBe(2);
    recipe.open();
    fireEvent.pointerDown(document.body);
    expect(recipe.expanded).toBe(false);
    recipe.destroy();
    recipe.destroy();
    expect([...root.childNodes]).toEqual(originalNodes);
    expect(host.innerHTML).toBe(originalHTML);
    recipe.open();
    expect(root.querySelector('.mk-thumbnail-nav__toggle')).toBeNull();
  });

  test('public close restores focus from the hidden panel and disabled initial choices are skipped', () => {
    media.reduced = true;
    const root = mount(navMarkup).querySelector('nav')!;
    const recipe = createThumbnailNav(root, { index: 1 });
    expect(recipe.index).toBe(0);
    recipe.open();
    root.querySelector<HTMLElement>('[data-mk-thumbnail-item]')!.focus();
    recipe.close();
    expect(document.activeElement).toBe(root.querySelector('.mk-thumbnail-nav__toggle'));
    recipe.destroy();
    expect(createFontCycle(null).active).toBe(false);
    expect(createThumbnailNav(null).expanded).toBe(false);
  });
});
