import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { NAV_STYLES, NAV_STYLE_ALIASES, createNav, type NavStyleAlias } from '../../src';
import { defineElements, type MkNavElement } from '../../src/elements';
import { Nav } from '../../src/react';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  localStorage.clear();
});

const markup = (attrs = 'class="mk-nav mk-nav--rail"') => `<div class="mk-shell">
  <main class="mk-shell__view">vista</main>
  <nav ${attrs}>
    <button class="mk-nav__button mk-nav__button--first" type="button">Cuenta</button>
    <div class="mk-nav__buttons">
      <button class="mk-nav__button" type="button" data-mk-value="home" aria-current="page"><span class="mk-nav__name">Inicio</span></button>
      <button class="mk-nav__button" type="button" data-mk-value="movements"><span class="mk-nav__name">Movimientos</span></button>
      <a class="mk-nav__button" href="#cuentas"><span class="mk-nav__name">Cuentas</span></a>
    </div>
  </nav>
</div>`;

describe('nav engine', () => {
  test('keeps the style in the markup, marks the current page and switches styles', () => {
    const host = mount(markup());
    const root = host.querySelector('nav')!;
    const nav = createNav(root);
    expect(nav.style).toBe('rail');
    expect(nav.index).toBe(0);
    expect(root.getAttribute('aria-label')).toBe('Principal');
    nav.setStyle('dock');
    expect(root.className).toBe('mk-nav mk-nav--dock');
    nav.setAccent(true);
    expect(root.classList.contains('mk-nav--accent')).toBe(true);
    nav.select('movements');
    expect(nav.index).toBe(1);
    expect(nav.items[0]!.hasAttribute('aria-current')).toBe(false);
    nav.select(2);
    expect(nav.items[2]!.getAttribute('aria-current')).toBe('page');
    nav.destroy();
    expect(host.innerHTML).toBe(markup());
  });

  test('a click emits mk:navigate (cancelable) and calls onSelect', () => {
    const host = mount(markup());
    const root = host.querySelector('nav')!;
    const onSelect = vi.fn();
    const nav = createNav(root, { onSelect });
    const seen: unknown[] = [];
    root.addEventListener('mk:navigate', (event) => seen.push((event as CustomEvent).detail.value));
    nav.items[1]!.click();
    expect(seen).toEqual(['movements']);
    expect(onSelect).toHaveBeenCalledWith(1, 'movements', nav.items[1]);
    expect(nav.index).toBe(1);
    const veto = (event: Event) => event.preventDefault();
    root.addEventListener('mk:navigate', veto);
    const link = nav.items[2]!;
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(nav.index).toBe(1);
    root.removeEventListener('mk:navigate', veto);
    host.querySelector<HTMLElement>('.mk-nav__button--first')!.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    nav.destroy();
  });

  test('defaults to pills, remembers the style and ignores unknown ones', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const host = mount(markup('class="mk-nav"'));
    const root = host.querySelector('nav')!;
    const nav = createNav(root, { storageKey: 'test-nav' });
    expect(nav.style).toBe('pills');
    nav.setStyle('wash');
    expect(localStorage.getItem('test-nav')).toBe('wash');
    nav.setStyle('nope' as never);
    expect(nav.style).toBe('wash');
    expect(warn).toHaveBeenCalled();
    nav.destroy();
    expect(root.className).toBe('mk-nav');
    const again = createNav(root, { storageKey: 'test-nav' });
    expect(again.style).toBe('wash');
    again.destroy();
    expect(NAV_STYLES).toHaveLength(7);
    warn.mockRestore();
  });

  test('reveal uncovers the shell from the first button, and is cancelled on destroy', () => {
    const host = mount(markup());
    const nav = createNav(host.querySelector('nav'), { reveal: true });
    const shell = host.querySelector('.mk-shell')!;
    expect(shell.querySelector('[data-mk-veil]')).not.toBeNull();
    nav.destroy();
    expect(shell.querySelector('[data-mk-veil]')).toBeNull();
    media.reduced = true;
    const still = createNav(host.querySelector('nav'), { reveal: true });
    expect(shell.querySelector('[data-mk-veil]')).toBeNull();
    still.destroy();
  });
});

describe('<mk-nav>', () => {
  test('nav-style and accent change in place; the element is a navigation landmark', () => {
    defineElements(['mk-nav']);
    const host = mount(`<mk-nav class="mk-nav mk-nav--pills" nav-style="card">
      <div class="mk-nav__buttons"><button class="mk-nav__button" data-mk-value="a">A</button></div>
    </mk-nav>`);
    const element = host.firstElementChild as MkNavElement;
    const instance = element.instance;
    expect(element.getAttribute('role')).toBe('navigation');
    expect(element.classList.contains('mk-nav--card')).toBe(true);
    element.setAttribute('nav-style', 'magnify');
    element.setAttribute('accent', '');
    expect(element.instance).toBe(instance);
    expect(element.className).toBe('mk-nav mk-nav--magnify mk-nav--accent');
    element.select('a');
    expect(element.querySelector('[aria-current="page"]')).not.toBeNull();
    element.remove();
    expect(element.className).toBe('mk-nav mk-nav--pills');
    expect(element.hasAttribute('role')).toBe(false);
  });
});

describe('React <Nav>', () => {
  test('renders the items, marks the active one and reports selections', () => {
    const onSelect = vi.fn();
    const { container, rerender } = render(
      <Nav
        navStyle="dock"
        accent
        items={[
          { value: 'home', label: 'Inicio', icon: <svg /> },
          { value: 'docs', label: 'Docs', href: '#docs', hideOnMobile: true },
        ]}
        active="home"
        onSelect={onSelect}
      />,
    );
    const nav = container.querySelector('nav')!;
    expect(nav.className).toBe('mk-nav mk-nav--dock mk-nav--accent');
    const [home, docs] = [...nav.querySelectorAll<HTMLElement>('.mk-nav__button')];
    expect(home!.getAttribute('aria-current')).toBe('page');
    expect(home!.querySelector('.mk-nav__icon')!.getAttribute('aria-hidden')).toBe('true');
    expect(docs!.localName).toBe('a');
    expect(docs!.hasAttribute('data-mk-hide-mobile')).toBe(true);
    fireEvent.click(docs!);
    expect(onSelect).toHaveBeenCalledWith('docs', expect.anything());
    rerender(<Nav navStyle="magnify" items={[{ value: 'home', label: 'Inicio' }]} active="none" />);
    expect(nav.className).toBe('mk-nav mk-nav--magnify');
    expect(nav.querySelector('[aria-current]')).toBeNull();
  });
});

describe('nav style names', () => {
  test('the old names still work and turn into the new ones', () => {
    const root = mount(markup('class="mk-nav mk-nav--clasica"')).querySelector<HTMLElement>('.mk-nav')!;
    const nav = createNav(root);
    expect(nav.style).toBe('sidebar');
    expect(root.classList.contains('mk-nav--sidebar')).toBe(true);
    expect(root.classList.contains('mk-nav--clasica')).toBe(false);
    for (const [old, now] of Object.entries(NAV_STYLE_ALIASES)) {
      nav.setStyle(old as NavStyleAlias);
      expect(nav.style).toBe(now);
    }
    nav.destroy();
  });
});

