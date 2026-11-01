import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, getByRole, queryByRole } from '@testing-library/dom';
import { createDrilldownMenu, type DrilldownMenuInstance, type DrilldownMenuItem } from '../../src/components/drilldown-menu/engine';
import { MkDrilldownMenuElement, defineDrilldownMenu } from '../../src/components/drilldown-menu/element';
import { gsap } from '../../src/core/gsap';
import { mount } from '../helpers';
import { media } from '../setup';

const data: DrilldownMenuItem[] = [
  { id: 'projects', label: 'Projects', description: 'Open a workspace', children: [
    { id: 'design', label: 'Design', children: [
      { id: 'copy', label: 'Copy link', description: 'Copy a shareable URL' },
      { id: 'archive', label: 'Archive', disabled: true },
    ] },
    { id: 'empty', label: 'Empty folder', children: [] },
  ] },
  { id: 'blocked', label: 'Unavailable', disabled: true, children: [{ id: 'secret', label: 'Secret' }] },
  { id: 'settings', label: 'Settings' },
];
const instances: DrilldownMenuInstance[] = [];
function setup(options = {}) {
  const root = mount('<div class="mk-drilldown-menu"></div>').firstElementChild as HTMLElement;
  const instance = createDrilldownMenu(root, { items: data, label: 'Workspace actions', ...options });
  instances.push(instance);
  return { root, instance };
}
const key = (target: Element, value: string) => fireEvent.keyDown(target, { key: value });

afterEach(() => {
  for (const instance of instances.splice(0)) instance.destroy();
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('drilldown-menu hierarchy and selection', () => {
  test('renders one named menu, descriptions, branches and disabled actions', () => {
    const { root, instance } = setup();
    expect(getByRole(root, 'menu', { name: 'Workspace actions' })).toBeTruthy();
    const projects = getByRole(root, 'menuitem', { name: 'Projects' });
    expect(projects.getAttribute('aria-describedby')).toBeTruthy();
    expect(projects.getAttribute('aria-haspopup')).toBe('menu');
    expect(getByRole(root, 'menuitem', { name: 'Unavailable' }).getAttribute('aria-disabled')).toBe('true');
    expect(instance.open('blocked')).toBe(false);
    expect(instance.open('settings')).toBe(false);
    expect(instance.open('missing')).toBe(false);
    expect(instance.path).toEqual([]);
  });

  test('opens three levels, emits the complete action path and restores parent focus', () => {
    const onSelect = vi.fn();
    const onPathChange = vi.fn();
    const { root, instance } = setup({ onSelect, onPathChange });
    const events = vi.fn();
    root.addEventListener('mk:select', events);
    fireEvent.click(getByRole(root, 'menuitem', { name: 'Projects' }));
    expect(instance.path).toEqual(['projects']);
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Design' }));
    fireEvent.click(getByRole(root, 'menuitem', { name: 'Design' }));
    expect(getByRole(root, 'menu', { name: 'Design' })).toBeTruthy();
    fireEvent.click(getByRole(root, 'menuitem', { name: 'Copy link' }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(data[0]!.children![0]!.children![0], ['projects', 'design', 'copy']);
    expect((events.mock.calls[0]![0] as CustomEvent).detail).toEqual({ item: data[0]!.children![0]!.children![0], path: ['projects', 'design', 'copy'] });
    expect(onPathChange.mock.calls.map(([path]) => path)).toEqual([['projects'], ['projects', 'design']]);
    fireEvent.click(getByRole(root, 'button', { name: 'Back', exact: true }));
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Design' }));
    fireEvent.click(getByRole(root, 'button', { name: 'Workspace actions' }));
    expect(instance.path).toEqual([]);
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Projects' }));
  });

  test('selection detail remains stable if an event listener changes the level', () => {
    const onSelect = vi.fn();
    const { root, instance } = setup({ path: ['projects', 'design'], onSelect });
    root.addEventListener('mk:select', () => instance.reset());
    fireEvent.click(getByRole(root, 'menuitem', { name: 'Copy link' }));
    expect(onSelect.mock.calls[0]![1]).toEqual(['projects', 'design', 'copy']);
  });
});

describe('drilldown-menu keyboard and focus', () => {
  test('roves over enabled items with arrows, Home and End and enters with Right/Enter', () => {
    const onSelect = vi.fn();
    const { root, instance } = setup({ onSelect });
    const projects = getByRole(root, 'menuitem', { name: 'Projects' });
    const settings = getByRole(root, 'menuitem', { name: 'Settings' });
    projects.focus();
    key(projects, 'ArrowDown');
    expect(document.activeElement).toBe(settings);
    expect(settings.tabIndex).toBe(0);
    expect(projects.tabIndex).toBe(-1);
    key(settings, 'ArrowDown');
    expect(document.activeElement).toBe(projects);
    key(projects, 'ArrowUp');
    expect(document.activeElement).toBe(settings);
    key(settings, 'Home');
    expect(document.activeElement).toBe(projects);
    key(projects, 'End');
    expect(document.activeElement).toBe(settings);
    key(settings, 'ArrowRight');
    expect(onSelect).not.toHaveBeenCalled();
    key(settings, 'Enter');
    expect(onSelect).toHaveBeenCalledTimes(1);
    instance.focusItem('projects');
    key(projects, 'ArrowRight');
    expect(instance.path).toEqual(['projects']);
    key(document.activeElement!, 'Enter');
    expect(instance.path).toEqual(['projects', 'design']);
    key(document.activeElement!, 'ArrowLeft');
    expect(instance.path).toEqual(['projects']);
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Design' }));
    key(document.activeElement!, 'Escape');
    expect(instance.path).toEqual([]);
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Projects' }));
  });

  test('disabled items cannot be selected by mouse, keyboard or imperative focus', () => {
    const onSelect = vi.fn();
    const { root, instance } = setup({ path: ['projects', 'design'], onSelect });
    const disabled = getByRole(root, 'menuitem', { name: 'Archive' });
    const copy = getByRole(root, 'menuitem', { name: 'Copy link' });
    copy.focus();
    fireEvent.click(disabled);
    key(disabled, 'Enter');
    instance.focusItem('archive');
    expect(document.activeElement).toBe(copy);
    expect(onSelect).not.toHaveBeenCalled();
    key(copy, ' ');
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  test('empty and all-disabled levels retain a keyboard stop and can go back', () => {
    const { root, instance } = setup();
    instance.open('projects');
    instance.open('empty');
    const menu = getByRole(root, 'menu', { name: 'Empty folder' });
    expect(menu.tabIndex).toBe(0);
    expect(document.activeElement).toBe(menu);
    expect(getByRole(root, 'status').textContent).toBe('No actions available');
    key(menu, 'Escape');
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Empty folder' }));
    instance.setItems([{ id: 'off', label: 'Offline', disabled: true }]);
    expect(getByRole(root, 'menu').tabIndex).toBe(0);
    expect(document.activeElement).toBe(getByRole(root, 'menu'));
  });
});

describe('drilldown-menu data updates and cleanup', () => {
  test('setPath truncates invalid paths; setItems repairs removed/disabled ancestors', () => {
    const onPathChange = vi.fn();
    const { root, instance } = setup({ onPathChange });
    instance.setPath(['projects', 'design', 'copy', 'missing']);
    expect(instance.path).toEqual(['projects', 'design']);
    expect(onPathChange).not.toHaveBeenCalled();
    instance.focusItem('copy');
    instance.setItems([{ ...data[0]!, children: [{ id: 'replacement', label: 'Replacement' }] }]);
    expect(instance.path).toEqual(['projects']);
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Replacement' }));
    expect(onPathChange).toHaveBeenLastCalledWith(['projects']);
    instance.setItems([{ ...data[0]!, disabled: true }]);
    expect(instance.path).toEqual([]);
    expect(document.activeElement).toBe(getByRole(root, 'menu'));
  });

  test('updates labels and empty state, preserves valid levels, and root/reset return home', () => {
    const { root, instance } = setup();
    instance.open('projects');
    instance.update({ label: 'Quick actions', backLabel: 'Previous level', emptyText: 'Nothing here' });
    expect(instance.path).toEqual(['projects']);
    expect(getByRole(root, 'button', { name: 'Previous level' })).toBeTruthy();
    instance.setItems(data.map((item) => item.id === 'projects' ? { ...item, label: 'Workspaces' } : item));
    expect(getByRole(root, 'menu', { name: 'Workspaces' })).toBeTruthy();
    instance.root();
    expect(instance.path).toEqual([]);
    instance.open('projects');
    instance.reset();
    expect(instance.path).toEqual([]);
    expect(instance.back()).toBe(false);
    instance.setItems([]);
    expect(getByRole(root, 'menu', { name: 'Quick actions' })).toBeTruthy();
    expect(getByRole(root, 'status').textContent).toBe('Nothing here');
    expect(queryByRole(root, 'menuitem')).toBeNull();
  });

  test('data/text updates preserve focused items and header controls without taking outside focus', () => {
    const { root, instance } = setup();
    instance.open('projects');
    instance.focusItem('empty');
    instance.setItems(data);
    expect(document.activeElement).toBe(getByRole(root, 'menuitem', { name: 'Empty folder' }));
    const back = getByRole(root, 'button', { name: 'Back' });
    back.focus();
    instance.update({ label: 'Commands' });
    expect(document.activeElement).toBe(back);
    const crumb = getByRole(root, 'button', { name: 'Commands' });
    crumb.focus();
    instance.update({ emptyText: 'Empty' });
    expect(document.activeElement).toBe(getByRole(root, 'button', { name: 'Commands' }));
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    instance.setItems(data);
    expect(document.activeElement).toBe(outside);
  });

  for (const reduced of [false, true]) {
    test(`rapid transitions keep one live menu and destroy restores original nodes (reduced=${reduced})`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-drilldown-menu" data-mk-ready="original"><button>Authored</button></div>').firstElementChild as HTMLElement;
      const original = root.firstElementChild as HTMLButtonElement;
      const authoredClick = vi.fn();
      original.addEventListener('click', authoredClick);
      const before = root.outerHTML;
      const instance = createDrilldownMenu(root, { items: data });
      instances.push(instance);
      const menu = root.querySelector<HTMLElement>('[role="menu"]')!;
      instance.open('projects');
      instance.open('design');
      instance.back();
      instance.root();
      instance.open('projects');
      expect(root.querySelectorAll('[role="menu"]')).toHaveLength(1);
      expect(root.querySelectorAll('[role="menuitem"]')).toHaveLength(2);
      instance.destroy();
      instance.destroy();
      expect(gsap.getTweensOf(menu)).toHaveLength(0);
      expect(root.outerHTML).toBe(before);
      expect(root.firstElementChild).toBe(original);
      fireEvent.click(original);
      expect(authoredClick).toHaveBeenCalledTimes(1);
      instance.setItems([]);
      instance.setPath(['projects']);
      instance.update({ label: 'After destroy' });
      expect(instance.open('projects')).toBe(false);
      expect(root.outerHTML).toBe(before);
    });
  }

  test('null roots provide an inert instance and exposed arrays do not mutate internal data', () => {
    const empty = createDrilldownMenu(null);
    expect(empty.open('none')).toBe(false);
    expect(empty.back()).toBe(false);
    empty.destroy();
    const { instance } = setup();
    instance.items[0]!.children = [];
    instance.path.push('blocked');
    expect(instance.path).toEqual([]);
    expect(instance.open('projects')).toBe(true);
    expect(instance.items).toHaveLength(2);
  });
});

describe('mk-drilldown-menu', () => {
  test('accepts data before connection, updates attributes/properties live, and reconnects cleanly', () => {
    defineDrilldownMenu();
    defineDrilldownMenu();
    const element = document.createElement('mk-drilldown-menu') as MkDrilldownMenuElement;
    element.items = data;
    document.body.append(element);
    expect(element).toBeInstanceOf(MkDrilldownMenuElement);
    expect(element.open('projects')).toBe(true);
    element.setAttribute('label', 'Commands');
    expect(element.path).toEqual(['projects']);
    element.setAttribute('path', JSON.stringify(['projects', 'design']));
    expect(element.path).toEqual(['projects', 'design']);
    element.setAttribute('items', '{broken');
    expect(getByRole(element, 'menuitem', { name: 'Copy link' })).toBeTruthy();
    element.setItems([]);
    expect(element.path).toEqual([]);
    element.remove();
    expect(element.childNodes).toHaveLength(0);
    document.body.append(element);
    expect(element.querySelectorAll('[role="menu"]')).toHaveLength(1);
    element.remove();
  });
});
