import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createTimeline } from '../../src/components/timeline/engine';
import { Timeline } from '../../src/components/timeline/react';
import { createActivityFeed } from '../../src/components/activity-feed/engine';
import { createTreeView } from '../../src/components/tree-view/engine';
import { TreeView } from '../../src/components/tree-view/react';
import type { TreeNode } from '../../src/core/tree';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html: string) => mount(html).firstElementChild as HTMLElement;

describe('timeline', () => {
  const EVENTS = [
    { id: 'a', title: 'Pedido recibido', time: '2026-11-20T09:00', status: 'done' as const, icon: '✓' },
    { id: 'b', title: 'Preparando envío', time: '2026-11-21T10:00', status: 'current' as const, description: 'En el almacén de Monterrey' },
    { id: 'c', title: 'Entrega', status: 'upcoming' as const, meta: 'Estimada: jueves' },
  ];

  test('an ordered list of events with times, states and text; destroy restores', () => {
    const root = host('<div class="mk-timeline"></div>');
    const timeline = createTimeline(root, { events: EVENTS, relative: false });
    const items = [...root.querySelectorAll<HTMLElement>('[data-mk-tl-item]')];
    expect(root.querySelector('ol')!.getAttribute('aria-label')).toBe('Historial');
    expect(items.map((item) => item.dataset.status)).toEqual(['done', 'current', 'upcoming']);
    expect(items[0]!.querySelector('[data-mk-tl-dot]')!.textContent).toBe('✓');
    expect(items[0]!.querySelector('time')!.getAttribute('datetime')).toBe(new Date(2026, 10, 20, 9).toISOString());
    expect(items[1]!.querySelector('[data-mk-tl-title]')!.textContent).toBe('Preparando envío (En curso)');
    expect(items[1]!.querySelector('[data-mk-tl-description]')!.textContent).toBe('En el almacén de Monterrey');
    expect(items[2]!.querySelector('time')).toBeNull();
    timeline.destroy();
    expect(root.outerHTML).toBe('<div class="mk-timeline"></div>');
  });

  test('add, update and remove in place; day headings; authored events', () => {
    const root = host('<div><ol><li data-status="done" data-time="2026-11-20">Alta<p>Cuenta creada</p></li><li data-time="2026-11-21">Primer pago</li></ol></div>');
    const before = root.outerHTML;
    const timeline = createTimeline(root, { group: true });
    expect(timeline.events.map((event) => event.title)).toEqual(['Alta', 'Primer pago']);
    expect(root.querySelectorAll('[data-mk-tl-day]').length).toBe(2);
    timeline.add({ id: 'n', title: 'Renovación', status: 'current' });
    timeline.update('e1', { status: 'error' });
    expect(root.querySelector<HTMLElement>('[data-mk-tl-item][data-id="e1"]')!.dataset.status).toBe('error');
    timeline.remove('e0');
    expect(timeline.events.map((event) => event.id)).toEqual(['e1', 'n']);
    timeline.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React: a new event at the end is added in place', () => {
    const view = render(<Timeline events={EVENTS.slice(0, 2)} />);
    view.rerender(<Timeline events={EVENTS} />);
    expect(view.container.querySelectorAll('[data-mk-tl-item]').length).toBe(3);
  });

  test('React: a new event on top while the old current one is done; a dropped description goes', () => {
    const view = render(<Timeline events={EVENTS} />);
    const next = [{ id: 'z', title: 'Reprogramado', status: 'current' as const }, ...EVENTS.map((event) => (event.id === 'b' ? { id: 'b', title: 'Preparando envío', status: 'done' as const } : event))];
    view.rerender(<Timeline events={next} />);
    const items = [...view.container.querySelectorAll<HTMLElement>('[data-mk-tl-item]')];
    expect(items.map((item) => `${item.dataset.id}:${item.dataset.status}`)).toEqual(['z:current', 'a:done', 'b:done', 'c:upcoming']);
    expect(items[2]!.querySelector('[data-mk-tl-description]')).toBeNull();
  });
});

describe('activity feed', () => {
  const now = new Date();
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
  const ITEMS = [
    { id: '1', actor: 'Ana Gómez', action: 'comentó en', target: 'Tarea 12', href: '#t12', time: ago(5), detail: '¿Lo vemos mañana?', kind: 'comment' as const },
    { id: '2', actor: { name: 'Luis Peña' }, action: 'cerró', target: 'Tarea 9', time: ago(90), kind: 'complete' as const },
    { id: '3', actor: 'Sofía Ruiz', action: 'subió', target: 'propuesta.pdf', time: ago(60 * 30), kind: 'upload' as const },
  ];

  test('entries under day headings with avatars, kinds, links, quotes and relative times', () => {
    const root = host('<div class="mk-activity-feed"></div>');
    createActivityFeed(root, { items: ITEMS });
    expect(root.querySelector('[role="feed"]')!.getAttribute('aria-label')).toBe('Actividad');
    const first = root.querySelector('[data-mk-af-item]')!;
    expect(first.querySelector('[data-mk-af-line]')!.textContent).toBe('Ana Gómez comentó en Tarea 12');
    expect(first.querySelector('a')!.getAttribute('href')).toBe('#t12');
    expect(first.querySelector('[data-mk-af-avatar]')!.textContent).toBe('AG');
    expect(first.querySelector('[data-mk-af-badge="comment"]')).not.toBeNull();
    expect(first.querySelector('blockquote')!.textContent).toBe('¿Lo vemos mañana?');
    expect(first.querySelector('time')!.textContent).toBe('hace 5 min');
    expect(root.querySelector('[data-mk-af-heading]')!.textContent).toBe('Hoy');
  });

  test('new activity: on top when at the top, behind a pill when scrolled down', () => {
    const root = host('<div></div>');
    const feed = createActivityFeed(root, { items: ITEMS });
    feed.prepend([{ id: '4', actor: 'Elena', action: 'creó', target: 'Sprint 7', time: now, kind: 'create' }]);
    expect(root.querySelector<HTMLElement>('[data-mk-af-item]')!.dataset.id).toBe('4');
    expect(root.querySelector('[data-mk-af-item]')!.hasAttribute('data-mk-fresh')).toBe(true);
    root.scrollTop = 200;
    Object.defineProperty(root, 'scrollTop', { configurable: true, value: 200, writable: true });
    feed.prepend([{ id: '5', actor: 'Tomás', action: 'mencionó a', target: 'Ana', time: now, kind: 'mention' }]);
    const pill = root.querySelector<HTMLButtonElement>('[data-mk-af-new]')!;
    expect(pill.hidden).toBe(false);
    expect(pill.textContent).toBe('↑ 1 novedad');
    expect(root.querySelector<HTMLElement>('[data-mk-af-item]')!.dataset.id).toBe('4');
    Object.defineProperty(root, 'scrollTop', { configurable: true, value: 0, writable: true });
    pill.click();
    expect(pill.hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('[data-mk-af-item]')!.dataset.id).toBe('5');
  });

  test('load more appends older entries, then says there are no more; destroy restores', async () => {
    const root = host('<div></div>');
    const pages = [[{ id: 'old', actor: 'Ana', action: 'abrió', target: 'Tarea 1', time: ago(60 * 24 * 10) }], []];
    const feed = createActivityFeed(root, { items: ITEMS.slice(0, 1), onLoadMore: () => Promise.resolve(pages.shift() ?? []) });
    const more = root.querySelector<HTMLButtonElement>('[data-mk-af-more]')!;
    more.click();
    await vi.waitFor(() => expect(feed.items.map((item) => item.id)).toEqual(['1', 'old']));
    more.click();
    await vi.waitFor(() => expect(root.querySelector('[data-mk-af-end]')!.textContent).toBe('No hay más actividad'));
    feed.destroy();
    expect(root.outerHTML).toBe('<div></div>');
  });
});

describe('tree view', () => {
  const NODES: TreeNode[] = [
    { id: 'docs', label: 'Documentos', children: [
      { id: 'cv', label: 'Currículum.pdf' },
      { id: 'facturas', label: 'Facturas', children: [{ id: 'f1', label: 'Enero' }, { id: 'f2', label: 'Febrero' }] },
    ] },
    { id: 'fotos', label: 'Fotos', children: [{ id: 'playa', label: 'Playa' }] },
    { id: 'notas', label: 'Notas.txt' },
  ];
  const item = (root: Element, id: string) => root.querySelector<HTMLElement>(`[role="treeitem"][data-id="${id}"]`)!;

  test('icons: folders whose lid opens with the branch, pages for leaves', () => {
    const root = host('<div class="mk-tree-view"></div>');
    createTreeView(root, { nodes: NODES, icons: true, expanded: ['docs'] });
    expect(item(root, 'docs').querySelector(':scope > [data-mk-tree-row] [data-mk-tree-folder]')).not.toBeNull();
    expect(item(root, 'cv').querySelector(':scope > [data-mk-tree-row] [data-mk-tree-page]')).not.toBeNull();
    expect(item(root, 'docs').querySelector('[data-mk-tree-folder] svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  test('dragging a node lifts a card; over a branch it marks it; dropping moves the node inside it', () => {
    const root = host('<div class="mk-tree-view"></div>');
    const onMove = vi.fn();
    const tree = createTreeView(root, { nodes: NODES, draggable: true, expanded: ['docs'], onMove });
    const source = item(root, 'cv').querySelector<HTMLElement>(':scope > [data-mk-tree-row]')!;
    const target = item(root, 'fotos').querySelector<HTMLElement>(':scope > [data-mk-tree-row]')!;
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      const at = (type: string, x: number, y: number, on: EventTarget = window) => on.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, buttons: 1, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'mouse' }));
      at('pointerdown', 10, 10, source);
      at('pointermove', 30, 40);
      const card = document.querySelector<HTMLElement>('[data-mk-tree-drag]')!;
      expect(card.textContent).toContain('Currículum.pdf');
      expect(card.getAttribute('aria-hidden')).toBe('true');
      expect(item(root, 'fotos').hasAttribute('data-mk-tree-over')).toBe(true);
      at('pointerup', 30, 40);
      expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'cv' }), expect.objectContaining({ id: 'fotos' }));
      expect(item(root, 'cv').parentElement!.closest('[role="treeitem"]')!.getAttribute('data-id')).toBe('fotos');
      expect(tree.expanded).toContain('fotos');
      expect(document.querySelector('[data-mk-tree-drag]')).toBeNull();
    } finally {
      document.elementFromPoint = original;
    }
  });

  test('a node cannot go into itself or one of its own branches', () => {
    const root = host('<div class="mk-tree-view"></div>');
    const onMove = vi.fn();
    createTreeView(root, { nodes: NODES, draggable: true, expanded: ['docs'], onMove });
    const source = item(root, 'docs').querySelector<HTMLElement>(':scope > [data-mk-tree-row]')!;
    const inside = item(root, 'facturas').querySelector<HTMLElement>(':scope > [data-mk-tree-row]')!;
    const original = document.elementFromPoint;
    document.elementFromPoint = () => inside;
    try {
      const at = (type: string, x: number, y: number, on: EventTarget = window) => on.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, buttons: 1, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'mouse' }));
      at('pointerdown', 10, 10, source);
      at('pointermove', 40, 60);
      expect(item(root, 'facturas').hasAttribute('data-mk-tree-over')).toBe(false);
      at('pointerup', 40, 60);
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = original;
    }
  });

  test('tree semantics: levels, positions, expanded state, one tabbable item', () => {
    const root = host('<div class="mk-tree-view"></div>');
    createTreeView(root, { nodes: NODES, expanded: ['docs'] });
    const tree = root.querySelector('[role="tree"]')!;
    expect(tree.getAttribute('aria-label')).toBe('Árbol');
    expect(item(root, 'docs').getAttribute('aria-expanded')).toBe('true');
    expect(item(root, 'fotos').getAttribute('aria-expanded')).toBe('false');
    expect(item(root, 'notas').hasAttribute('aria-expanded')).toBe(false);
    expect([item(root, 'f1').getAttribute('aria-level'), item(root, 'facturas').getAttribute('aria-posinset'), item(root, 'facturas').getAttribute('aria-setsize')]).toEqual(['3', '2', '2']);
    expect(item(root, 'playa').closest('[role="group"]')!.hasAttribute('hidden')).toBe(true);
    expect(root.querySelectorAll('[role="treeitem"][tabindex="0"]').length).toBe(1);
  });

  test('keyboard: arrows move, → opens and enters, ← closes and goes up, Enter selects, typing jumps', () => {
    const root = host('<div></div>');
    const onSelect = vi.fn();
    const tree = createTreeView(root, { nodes: NODES, onSelect });
    item(root, 'docs').focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(tree.expanded).toEqual(['docs']);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(item(root, 'cv'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item(root, 'facturas'));
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'facturas' }));
    expect(item(root, 'facturas').getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(item(root, 'docs'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(tree.expanded).toEqual([]);
    fireEvent.keyDown(document.activeElement!, { key: 'n' });
    expect(document.activeElement).toBe(item(root, 'notas'));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    fireEvent.keyDown(document.activeElement!, { key: '*' });
    expect(tree.expanded.sort()).toEqual(['docs', 'fotos']);
  });

  test('three-state checks from clicks and Space; onCheck lists every checked id', () => {
    const root = host('<div></div>');
    const onCheck = vi.fn();
    createTreeView(root, { nodes: NODES, checkable: true, expanded: true, checked: ['f1'], onCheck });
    expect(item(root, 'facturas').getAttribute('aria-checked')).toBe('mixed');
    expect(item(root, 'docs').getAttribute('aria-checked')).toBe('mixed');
    item(root, 'f2').querySelector<HTMLElement>('[data-mk-tree-check]')!.click();
    expect(item(root, 'facturas').getAttribute('aria-checked')).toBe('true');
    item(root, 'docs').focus();
    fireEvent.keyDown(item(root, 'docs'), { key: ' ' });
    expect(item(root, 'cv').getAttribute('aria-checked')).toBe('true');
    expect(onCheck).toHaveBeenLastCalledWith(expect.arrayContaining(['docs', 'cv', 'facturas', 'f1', 'f2']));
  });

  test('search marks, opens and hides; clearing restores; lazy children load', async () => {
    const root = host('<div></div>');
    const loadChildren = vi.fn(async () => [{ id: 'nuevo', label: 'Cargado' }]);
    const tree = createTreeView(root, { nodes: [...NODES, { id: 'lazy', label: 'Remoto', hasChildren: true }], search: true, loadChildren });
    const input = root.querySelector<HTMLInputElement>('[data-mk-tree-search]')!;
    input.value = 'febr';
    fireEvent.input(input);
    expect(item(root, 'f2').hidden).toBe(false);
    expect(item(root, 'cv').hidden).toBe(true);
    expect(item(root, 'facturas').getAttribute('aria-expanded')).toBe('true');
    expect(item(root, 'f2').querySelector('mark')!.textContent).toBe('Febr');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('1 coincidencia');
    input.value = '';
    fireEvent.input(input);
    expect(tree.expanded).toEqual([]);
    tree.expand('lazy');
    expect(loadChildren).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(item(root, 'nuevo')).not.toBeNull());
  });

  test('destroy restores; React follows checked', () => {
    const root = host('<div></div>');
    createTreeView(root, { nodes: NODES, search: 'Filtrar' }).destroy();
    expect(root.outerHTML).toBe('<div></div>');
    const view = render(<TreeView nodes={NODES} checkable checked={[]} expanded />);
    view.rerender(<TreeView nodes={NODES} checkable checked={['fotos']} expanded />);
    expect(view.container.querySelector('[data-id="playa"]')!.getAttribute('aria-checked')).toBe('true');
  });
});
