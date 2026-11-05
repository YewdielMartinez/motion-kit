import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createBranchNav, type BranchNavItem } from '../../src/components/branch-nav/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const ITEMS: BranchNavItem[] = [
  {
    label: 'Primeros pasos',
    children: [
      { value: 'install', label: 'Instalación', icon: 'download' },
      { value: 'quick', label: 'Inicio rápido', icon: 'rocket_launch' },
      { value: 'config', label: 'Configuración', icon: 'settings', disabled: true },
    ],
  },
  {
    label: 'Componentes',
    children: [
      { value: 'buttons', label: 'Botones', icon: 'touch_app', href: '#botones' },
      { value: 'toasts', label: 'Avisos' },
    ],
  },
  { label: 'Novedades', value: 'news' },
];

const MARKUP = `<div class="mk-branch-nav" style="color: red"><ul>
  <li data-open><span>Primeros pasos</span><ul>
    <li><button type="button" data-value="install"><span class="mk-icon">download</span>Instalación</button></li>
    <li><button type="button" data-value="quick" aria-current="true"><span class="mk-icon">rocket_launch</span>Inicio rápido</button></li>
  </ul></li>
  <li><span>Componentes</span><ul>
    <li><a href="#botones">Botones</a></li>
  </ul></li>
  <li><a href="#novedades" data-value="news">Novedades</a></li>
</ul></div>`;

const nav = (html = '<nav class="mk-branch-nav"></nav>') => mount(html).firstElementChild as HTMLElement;
const rows = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-mk-branch-row]')];
const headers = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-mk-branch-header]')];
const current = (root: HTMLElement) => root.querySelector<HTMLElement>('[aria-current]')?.textContent;
const key = (el: HTMLElement, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

describe('branch-nav', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = nav();
      const before = root.outerHTML;
      const instance = createBranchNav(root, { items: ITEMS, color: '#f5f5f5', rowHeight: 32 });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      expect(root.style.getPropertyValue('--mk-branch-nav-row')).toBe('32px');
      rows(root)[1]!.click();
      headers(root)[0]!.click();
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });

    test(`destroy() restores a nested list${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = nav(MARKUP);
      const before = root.outerHTML;
      const instance = createBranchNav(root);
      expect(root.querySelector(':scope > ul:not([data-mk-branch-list])')!.hasAttribute('hidden')).toBe(true);
      expect(root.getAttribute('role')).toBe('navigation');
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('builds sections, branches and the default active child', () => {
    const root = nav();
    const instance = createBranchNav(root, { items: ITEMS });
    expect(headers(root).map((h) => h.textContent)).toEqual(['Primeros pasos', 'Componentes', 'Novedades']);
    expect(headers(root)[0]!.getAttribute('aria-expanded')).toBe('true');
    expect(headers(root)[1]!.getAttribute('aria-expanded')).toBe('false');
    expect(headers(root)[2]!.hasAttribute('aria-expanded')).toBe(false);
    expect(root.querySelectorAll('[data-mk-branch-elbow]')).toHaveLength(5);
    // Empty defaultActive: the first child of the open section.
    expect(instance.active).toBe('install');
    expect(current(root)).toBe('downloadInstalación');
    expect(rows(root)[3]!.tagName).toBe('A');
    expect(rows(root)[3]!.getAttribute('href')).toBe('#botones');
    expect(rows(root)[2]!.getAttribute('aria-disabled')).toBe('true');
  });

  test('selecting moves aria-current and the accent route, and reports it', () => {
    media.reduced = true;
    const onSelect = vi.fn();
    const root = nav();
    const events: string[] = [];
    root.addEventListener('mk:select', (event) => events.push((event as CustomEvent<{ value: string }>).detail.value));
    const instance = createBranchNav(root, { items: ITEMS, onSelect });
    const accents = [...root.querySelectorAll<SVGPathElement>('[data-mk-branch-accent]')];
    expect(accents[0]!.style.visibility).toBe('');
    expect(accents[1]!.style.visibility).toBe('hidden');
    rows(root)[1]!.click();
    expect(instance.active).toBe('quick');
    expect(rows(root)[1]!.getAttribute('aria-current')).toBe('true');
    expect(rows(root)[0]!.hasAttribute('aria-current')).toBe(false);
    expect(accents[0]!.style.visibility).toBe('hidden');
    expect(accents[1]!.style.visibility).toBe('');
    expect(onSelect).toHaveBeenCalledWith('quick', ITEMS[0]!.children![1]);
    expect(events).toEqual(['quick']);
    // Disabled children do not select.
    rows(root)[2]!.click();
    expect(instance.active).toBe('quick');
    // A leaf section selects; links use aria-current="page" when they are links.
    headers(root)[2]!.click();
    expect(instance.active).toBe('news');
    expect(headers(root)[2]!.getAttribute('aria-current')).toBe('true');
    expect(accents.every((path) => path.style.visibility === 'hidden')).toBe(true);
    // select() opens a folded section.
    instance.select('buttons');
    expect(headers(root)[1]!.getAttribute('aria-expanded')).toBe('true');
    expect(rows(root)[3]!.getAttribute('aria-current')).toBe('page');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  test('a header folds and unfolds its children', () => {
    const onToggle = vi.fn();
    const root = nav();
    const instance = createBranchNav(root, { items: ITEMS, defaultOpen: [0, 1], onToggle });
    const group = root.querySelector<HTMLElement>('[data-mk-branch-group]')!;
    expect(instance.open).toEqual([0, 1]);
    headers(root)[0]!.click();
    expect(headers(root)[0]!.getAttribute('aria-expanded')).toBe('false');
    expect(group.hasAttribute('inert')).toBe(true);
    expect(onToggle).toHaveBeenLastCalledWith(0, false);
    expect(instance.open).toEqual([1]);
    // Interrupted: opening again right away.
    headers(root)[0]!.click();
    expect(headers(root)[0]!.getAttribute('aria-expanded')).toBe('true');
    expect(group.hidden).toBe(false);
    expect(onToggle).toHaveBeenLastCalledWith(0, true);
    instance.destroy();
  });

  test('reduced motion folds at once', () => {
    media.reduced = true;
    const root = nav();
    createBranchNav(root, { items: ITEMS });
    const group = root.querySelector<HTMLElement>('[data-mk-branch-group]')!;
    headers(root)[0]!.click();
    expect(group.hidden).toBe(true);
    headers(root)[0]!.click();
    expect(group.hidden).toBe(false);
    expect(group.getAttribute('style')).toBeNull();
  });

  test('keyboard: arrows move, left folds, right unfolds and enters', () => {
    media.reduced = true;
    const root = nav();
    const instance = createBranchNav(root, { items: ITEMS });
    const [first, second] = headers(root);
    first!.focus();
    key(first!, 'ArrowDown');
    expect(document.activeElement).toBe(rows(root)[0]);
    key(rows(root)[0]!, 'ArrowLeft');
    expect(document.activeElement).toBe(first);
    key(first!, 'ArrowLeft');
    expect(instance.open).toEqual([]);
    key(first!, 'ArrowDown');
    expect(document.activeElement).toBe(second);
    key(second!, 'ArrowRight');
    expect(instance.open).toEqual([1]);
    key(second!, 'ArrowRight');
    expect(document.activeElement).toBe(rows(root)[3]);
    key(rows(root)[3]!, 'End');
    expect(document.activeElement).toBe(headers(root)[2]);
    key(headers(root)[2]!, 'Home');
    expect(document.activeElement).toBe(first);
    // Space on a link selects it.
    rows(root)[3]!.focus();
    key(rows(root)[3]!, ' ');
    expect(instance.active).toBe('buttons');
  });

  test('reads a nested list: labels, icons, open sections and the active item', () => {
    media.reduced = true;
    const root = nav(MARKUP);
    const instance = createBranchNav(root);
    expect(instance.active).toBe('quick');
    expect(instance.open).toEqual([0]);
    expect(rows(root)[0]!.querySelector('.mk-icon')!.textContent).toBe('download');
    expect(rows(root)[0]!.querySelector('[data-mk-branch-label]')!.textContent).toBe('Instalación');
    expect(rows(root)[2]!.getAttribute('href')).toBe('#botones');
    expect(headers(root)[2]!.getAttribute('href')).toBe('#novedades');
  });

  test('update() changes visual options in place; values removed elsewhere stay removed', () => {
    const root = nav();
    const instance = createBranchNav(root, { items: ITEMS, accentColor: '#ff0000' });
    const list = root.querySelector('[data-mk-branch-list]');
    instance.update({ accentColor: '#00ff00', trunk: 20 });
    expect(root.style.getPropertyValue('--mk-branch-nav-accent')).toBe('#00ff00');
    expect(root.style.getPropertyValue('--mk-branch-nav-trunk')).toBe('20px');
    expect(root.querySelector('[data-mk-branch-list]')).toBe(list);
    instance.update({ trunk: undefined });
    expect(root.style.getPropertyValue('--mk-branch-nav-trunk')).toBe('');
    root.style.removeProperty('--mk-branch-nav-accent');
    instance.update({ accentColor: undefined });
    expect(root.style.getPropertyValue('--mk-branch-nav-accent')).toBe('');
  });

  test('empty items show the empty text', () => {
    const root = nav();
    const instance = createBranchNav(root, { items: [] });
    expect(root.hasAttribute('data-mk-empty')).toBe(true);
    expect(root.querySelector('[data-mk-branch-empty]')!.textContent).toBe('Sin secciones');
    expect(instance.active).toBe('');
  });
});
