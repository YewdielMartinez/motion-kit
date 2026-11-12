import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { NAV_STYLES, NAV_STYLE_ALIASES, createNav, type NavStyleAlias } from '../../src';
import { defineElements, type MkNavElement } from '../../src/elements';
import { Nav } from '../../src/react';
import { NavUserChip, navInitials } from '../../src/components/nav/react';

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


describe('nav dividers', () => {
  test('dividers: false marks the root, setDividers() switches it, destroy() restores it', () => {
    const host = mount(markup('class="mk-nav mk-nav--sidebar"'));
    const root = host.querySelector('nav')!;
    const nav = createNav(root);
    expect(root.hasAttribute('data-mk-dividers')).toBe(false);
    nav.setDividers(false);
    expect(root.getAttribute('data-mk-dividers')).toBe('false');
    nav.setDividers(true);
    expect(root.hasAttribute('data-mk-dividers')).toBe(false);
    nav.destroy();
    const off = createNav(root, { dividers: false });
    expect(root.getAttribute('data-mk-dividers')).toBe('false');
    off.destroy();
    expect(host.innerHTML).toBe(markup('class="mk-nav mk-nav--sidebar"'));
    root.setAttribute('data-mk-dividers', 'false');
    const fromMarkup = createNav(root);
    expect(root.getAttribute('data-mk-dividers')).toBe('false');
    fromMarkup.setDividers(true);
    expect(root.hasAttribute('data-mk-dividers')).toBe(false);
    fromMarkup.destroy();
    expect(root.getAttribute('data-mk-dividers')).toBe('false');
  });

  test('<mk-nav dividers="false"> and React dividers={false}', () => {
    defineElements(['mk-nav']);
    const host = mount(`<mk-nav class="mk-nav mk-nav--magnify" dividers="false"><div class="mk-nav__buttons"></div></mk-nav>`);
    const element = host.firstElementChild as MkNavElement;
    expect(element.getAttribute('data-mk-dividers')).toBe('false');
    const instance = element.instance;
    element.setAttribute('dividers', 'true');
    expect(element.instance).toBe(instance);
    expect(element.hasAttribute('data-mk-dividers')).toBe(false);
    element.setAttribute('dividers', 'false');
    expect(element.getAttribute('data-mk-dividers')).toBe('false');
    element.removeAttribute('dividers');
    expect(element.hasAttribute('data-mk-dividers')).toBe(false);

    const { container, rerender } = render(<Nav navStyle="sidebar" dividers={false} items={[{ value: 'home', label: 'Inicio' }]} />);
    expect(container.querySelector('nav')!.getAttribute('data-mk-dividers')).toBe('false');
    rerender(<Nav navStyle="sidebar" items={[{ value: 'home', label: 'Inicio' }]} />);
    expect(container.querySelector('nav')!.hasAttribute('data-mk-dividers')).toBe(false);
  });

  test('the CSS draws every divider with --mk-nav-divider and turns it transparent when off', () => {
    const css = readFileSync(resolve(__dirname, '../../src/components/nav/nav.css'), 'utf8');
    expect(css).not.toMatch(/solid var\(--md-sys-color-surface-container\)/);
    expect(css.match(/var\(--mk-nav-divider, var\(--md-sys-color-surface-container\)\)/g)!.length).toBeGreaterThanOrEqual(7);
    expect(css).toMatch(
      /\.mk-shell:has\(> \.mk-nav:is\(\[data-mk-dividers='false'\], \[dividers='false'\]\)\),\s*\.mk-nav:is\(\[data-mk-dividers='false'\], \[dividers='false'\]\)\s*\{\s*--mk-nav-divider: transparent;/,
    );
  });
});

describe('nav user chip', () => {
  test('React user: avatar initials, name, sublabel, tooltip and accessible name, after the actions', () => {
    const { container } = render(
      <Nav
        navStyle="rail"
        items={[{ value: 'home', label: 'Inicio' }]}
        actions={
          <button type="button" className="mk-nav__button mk-nav__button--action">
            Opciones
          </button>
        }
        user={{ name: 'Ana Ruiz Pérez', sublabel: 'Administradora' }}
      />,
    );
    const actions = container.querySelector('.mk-nav__actions')!;
    const chip = actions.lastElementChild as HTMLElement;
    expect(chip.className).toBe('mk-nav__button mk-nav__button--action mk-nav__user');
    expect(chip.localName).toBe('button');
    expect(chip.getAttribute('type')).toBe('button');
    expect(chip.title).toBe('Ana Ruiz Pérez');
    expect(chip.getAttribute('aria-label')).toBe('Ana Ruiz Pérez, Administradora');
    const avatar = chip.querySelector('.mk-nav__avatar')!;
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
    expect(avatar.textContent).toBe('AR');
    expect(chip.querySelector('.mk-nav__name .mk-nav__user-name')!.textContent).toBe('Ana Ruiz Pérez');
    expect(chip.querySelector('.mk-nav__name .mk-nav__sublabel')!.textContent).toBe('Administradora');
  });

  test('an image avatar, a link and a user without actions', () => {
    const onClick = vi.fn();
    const { container } = render(<Nav items={[]} user={{ name: 'Leo', avatar: '/leo.png', href: '#perfil', onClick }} />);
    const chip = container.querySelector<HTMLAnchorElement>('.mk-nav__actions > a.mk-nav__user')!;
    expect(chip.getAttribute('href')).toBe('#perfil');
    expect(chip.hasAttribute('aria-label')).toBe(false);
    const img = chip.querySelector('.mk-nav__avatar > img')!;
    expect(img.getAttribute('src')).toBe('/leo.png');
    expect(img.getAttribute('alt')).toBe('');
    expect(chip.querySelector('.mk-nav__sublabel')).toBeNull();
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalledTimes(1);
    const { container: own } = render(<NavUserChip name="Bea" initials="B·" label="Cuenta de Bea" />);
    expect(own.querySelector('.mk-nav__avatar')!.textContent).toBe('B·');
    expect(own.querySelector('.mk-nav__user')!.getAttribute('aria-label')).toBe('Cuenta de Bea');
    expect(navInitials('  émile   zola  ')).toBe('ÉZ');
  });

  test('the engine gives a markup user chip its name as tooltip, and takes it back on destroy', () => {
    const host = mount(`<nav class="mk-nav mk-nav--dock">
      <div class="mk-nav__buttons"></div>
      <div class="mk-nav__actions"><button class="mk-nav__button mk-nav__button--action mk-nav__user" type="button"><span class="mk-nav__avatar" aria-hidden="true">AR</span><span class="mk-nav__name"><span class="mk-nav__user-name">Ana  Ruiz</span><span class="mk-nav__sublabel">Admin</span></span></button></div>
    </nav>`);
    const before = host.innerHTML;
    const nav = createNav(host.querySelector('nav'));
    expect(host.querySelector('.mk-nav__user')!.getAttribute('title')).toBe('Ana Ruiz');
    nav.destroy();
    expect(host.innerHTML).toBe(before);
  });

  test('the CSS collapses the chip to its avatar in rail, dock and on phones', () => {
    const css = readFileSync(resolve(__dirname, '../../src/components/nav/nav.css'), 'utf8');
    expect(css).toMatch(/\.mk-nav:is\(\.mk-nav--rail, \.mk-nav--dock\) \.mk-nav__button\.mk-nav__user \{[^}]*--mk-nav-avatar: var\(--mk-nav-avatar-size-compact, 40px\)/);
    expect(css).toMatch(/max-width: 679\.98px[\s\S]*\.mk-nav \.mk-nav__button\.mk-nav__user \{[^}]*--mk-nav-avatar-size-compact, 48px/);
    for (const name of ['--mk-nav-width', '--mk-nav-item-height', '--mk-nav-item-radius', '--mk-nav-color', '--mk-nav-avatar-bg', '--mk-nav-avatar-color']) expect(css).toContain(name);
  });
});
