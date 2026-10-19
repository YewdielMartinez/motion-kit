import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { TIMING, createIsland, gsap } from '../../src';
import { defineElements, type MkIslandElement } from '../../src/elements';
import { Island } from '../../src/react';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.classList.remove('mk-failed');
  media.reduced = false;
});

const markup = `<nav class="mk-island" aria-label="Principal">
  <button type="button" class="mk-island__backdrop" data-mk-island-close tabindex="-1" aria-label="Cerrar"></button>
  <div class="mk-island__shell">
    <div class="mk-island__glass" aria-hidden="true"></div>
    <div class="mk-island__header">
      <a href="#inicio" class="mk-island__brand">iYO</a>
      <div class="mk-island__actions">
        <a href="#producto" class="mk-island__cta">Explorar</a>
        <button type="button" class="mk-island__button" data-mk-island-toggle="menu" aria-label="Menú">·</button>
        <button type="button" class="mk-island__button" data-mk-island-toggle="cart" aria-label="Carrito">⌑</button>
      </div>
    </div>
    <div class="mk-island__content"><div>
      <section class="mk-island__panel" data-mk-island-panel="menu" aria-label="Productos">
        <div class="mk-island__row" data-mk-island-item><a class="mk-island-card" href="#uno">Uno</a></div>
        <div class="mk-island__row" data-mk-island-item><a class="mk-island-card" href="#dos">Dos</a></div>
      </section>
      <section class="mk-island__panel" data-mk-island-panel="cart" aria-label="Carrito">
        <p data-mk-island-item>Vacío</p>
      </section>
    </div></div>
  </div>
</nav>`;

describe('island (iyo navbar)', () => {
  test('opens a panel: aria-expanded, the other panel hidden and inert, rows staggered 0.15 s + 0.025 s', () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const island = createIsland(root, { entrance: false });
    const [menuButton, cartButton] = root.querySelectorAll<HTMLButtonElement>('[data-mk-island-toggle]');
    const [menu, cart] = root.querySelectorAll<HTMLElement>('[data-mk-island-panel]');
    expect(menuButton!.getAttribute('aria-expanded')).toBe('false');
    expect(menuButton!.getAttribute('aria-controls')).toBe(menu!.id);
    expect(menu!.hasAttribute('inert')).toBe(true);
    menuButton!.click();
    expect(island.active).toBe('menu');
    expect(root.getAttribute('data-mk-active')).toBe('menu');
    expect(root.hasAttribute('data-mk-open')).toBe(true);
    expect(menuButton!.getAttribute('aria-expanded')).toBe('true');
    expect(menu!.hasAttribute('inert')).toBe(false);
    expect(cart!.hidden).toBe(true);
    expect(root.querySelector('.mk-island__cta')!.hasAttribute('inert')).toBe(true);
    const rows = [...root.querySelectorAll<HTMLElement>('[data-mk-island-item]')];
    expect(rows.map((row) => row.style.getPropertyValue('--mk-island-delay'))).toEqual(['0.15s', '0.175s', '0.2s']);
    // The other trigger switches straight to its panel.
    cartButton!.click();
    expect(island.active).toBe('cart');
    expect(menu!.hidden).toBe(true);
    expect(cart!.hidden).toBe(false);
    // The same trigger closes.
    cartButton!.click();
    expect(island.active).toBe(null);
    expect(root.hasAttribute('data-mk-open')).toBe(false);
    island.destroy();
    expect(root.outerHTML).toBe(mount(markup).firstElementChild!.outerHTML);
  });

  test('Escape and the backdrop close and give focus back to the trigger; a link inside closes', () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const island = createIsland(root, { entrance: false });
    const menuButton = root.querySelector<HTMLButtonElement>('[data-mk-island-toggle="menu"]')!;
    menuButton.focus();
    island.open('menu');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(island.active).toBe(null);
    expect(document.activeElement).toBe(menuButton);
    island.open('menu');
    root.querySelector<HTMLButtonElement>('[data-mk-island-close]')!.click();
    expect(island.active).toBe(null);
    island.open('menu');
    root.querySelector<HTMLAnchorElement>('.mk-island-card')!.click();
    expect(island.active).toBe(null);
    island.destroy();
  });

  test('closes once the page scrolls after a wheel (iyo), not on scroll alone', () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const island = createIsland(root, { entrance: false });
    island.open('menu');
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 40 });
    window.dispatchEvent(new Event('scroll'));
    expect(island.active).toBe('menu');
    window.dispatchEvent(new Event('wheel'));
    window.dispatchEvent(new Event('scroll'));
    expect(island.active).toBe(null);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    island.destroy();
  });

  test('enters from above: yPercent −300 → 0 over 1.8 s; reduced motion stays put', () => {
    const root = mount(markup).firstElementChild as HTMLElement;
    const shell = root.querySelector<HTMLElement>('.mk-island__shell')!;
    const island = createIsland(root);
    const tween = gsap.getTweensOf(shell)[0]!;
    expect(tween.duration()).toBeCloseTo(TIMING.island.entrance);
    expect(TIMING.island.entrance).toBe(1.8);
    expect(Number(gsap.getProperty(shell, 'yPercent'))).toBe(-300);
    tween.progress(1);
    expect(Number(gsap.getProperty(shell, 'yPercent'))).toBe(0);
    island.destroy();
    expect(shell.hasAttribute('style')).toBe(false);
    media.reduced = true;
    const still = createIsland(root);
    expect(gsap.getTweensOf(shell)).toHaveLength(0);
    still.destroy();
  });

  test('<mk-island> and <Island> mount', () => {
    defineElements();
    const host = mount(markup.replace('<nav class="mk-island"', '<mk-island entrance="false"').replace('</nav>', '</mk-island>'));
    const element = host.querySelector('mk-island') as MkIslandElement;
    expect(element.instance).not.toBeNull();
    element.querySelector<HTMLButtonElement>('[data-mk-island-toggle="menu"]')!.click();
    expect(element.getAttribute('data-mk-active')).toBe('menu');
    const onChange = vi.fn();
    const { container } = render(
      <Island
        brand={<a href="/">Marca</a>}
        cta={{ href: '#x', label: 'Explorar' }}
        entrance={false}
        onChange={onChange}
        panels={[
          { name: 'menu', label: 'Menú', content: <a href="#a">A</a> },
          { name: 'cart', label: 'Carrito', icon: '⌑', content: <p>Vacío</p> },
        ]}
      />,
    );
    const nav = container.querySelector('.mk-island')!;
    expect(nav.querySelectorAll('.mk-island__dots > i')).toHaveLength(9);
    act(() => nav.querySelector<HTMLButtonElement>('[data-mk-island-toggle="menu"]')!.click());
    expect(onChange).toHaveBeenLastCalledWith('menu');
    expect(nav.getAttribute('data-mk-active')).toBe('menu');
  });
});
