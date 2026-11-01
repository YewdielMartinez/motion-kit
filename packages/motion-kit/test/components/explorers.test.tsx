import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createFileExplorer } from '../../src/components/file-explorer/engine';
import { FileExplorer } from '../../src/components/file-explorer/react';
import { createJsonViewer, jsonPath } from '../../src/components/json-viewer/engine';
import { JsonViewer } from '../../src/components/json-viewer/react';
import type { FileEntry } from '../../src/core/files';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html = '<div class="mk-file-explorer"></div>') => mount(html).firstElementChild as HTMLElement;

const FILES: FileEntry[] = [
  { id: 'docs', name: 'Documentos', children: [
    { id: 'cv', name: 'Currículum.pdf', size: 184_320, modified: '2026-10-02' },
    { id: 'facturas', name: 'Facturas', children: [{ id: 'f1', name: 'Enero.pdf', size: 52_000 }] },
    { id: 'carta', name: 'Carta.docx', size: 24_000, modified: '2026-09-12' },
  ] },
  { id: 'fotos', name: 'Fotos', children: [{ id: 'playa', name: 'Playa.jpg', size: 2_400_000 }] },
  { id: 'notas', name: 'notas.txt', size: 900 },
];

const names = (root: Element) => [...root.querySelectorAll('[data-mk-fx-item] [data-mk-fx-name]')].map((name) => name.textContent);
const item = (root: Element, id: string) => root.querySelector<HTMLElement>(`[data-mk-fx-item][data-id="${id}"]`)!;
const key = (root: Element, init: KeyboardEventInit) => fireEvent.keyDown(root.ownerDocument.activeElement ?? root, init);

describe('file explorer', () => {
  test('the bar, the folder tree, the content (folders first) and the status; destroy restores', () => {
    const root = host();
    const explorer = createFileExplorer(root, { files: FILES, rootLabel: 'Mi unidad' });
    expect(root.getAttribute('role')).toBe('region');
    expect(names(root)).toEqual(['Documentos', 'Fotos', 'notas.txt']);
    expect(item(root, 'docs').getAttribute('aria-label')).toBe('Documentos, carpeta, 3 elementos');
    expect(item(root, 'notas').getAttribute('aria-label')).toBe('notas.txt, 900 B');
    expect(item(root, 'notas').querySelector('[data-mk-fx-icon]')!.getAttribute('data-family')).toBe('doc');
    expect([...root.querySelectorAll('[role="treeitem"]')].map((node) => node.getAttribute('data-id'))).toEqual(['/', 'docs', 'facturas', 'fotos']);
    expect(root.querySelector('[data-mk-crumb]')!.textContent).toContain('Mi unidad');
    expect(root.querySelector('[data-mk-fx-count]')!.textContent).toBe('3 elementos');
    expect(root.querySelector<HTMLButtonElement>('[data-mk-fx-tool="up"]')!.disabled).toBe(true);
    expect(explorer.folder).toBe('/');
    explorer.destroy();
    expect(root.outerHTML).toBe('<div class="mk-file-explorer"></div>');
  });

  test('opening folders: double click, Enter, the breadcrumb and the tree; Backspace goes up to the folder it left', () => {
    const root = host();
    const onNavigate = vi.fn();
    const explorer = createFileExplorer(root, { files: FILES, onNavigate });
    fireEvent.dblClick(item(root, 'docs'));
    expect(explorer.folder).toBe('docs');
    expect(onNavigate).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'docs' }));
    expect(names(root)).toEqual(['Facturas', 'Carta.docx', 'Currículum.pdf']);
    expect([...root.querySelectorAll('[data-mk-crumb]')].map((crumb) => crumb.textContent?.trim())).toEqual(['Inicio', 'Documentos']);
    expect(root.querySelector('[role="treeitem"][data-id="docs"]')!.getAttribute('aria-selected')).toBe('true');
    item(root, 'facturas').focus();
    key(root, { key: 'Enter' });
    expect(explorer.folder).toBe('facturas');
    expect(document.activeElement).toBe(item(root, 'f1'));
    key(root, { key: 'Backspace' });
    expect(explorer.folder).toBe('docs');
    expect(explorer.selection).toEqual(['facturas']);
    expect(document.activeElement).toBe(item(root, 'facturas'));
    root.querySelector<HTMLAnchorElement>('a[data-mk-crumb-link]')!.click();
    expect(explorer.folder).toBe('/');
    expect(explorer.selection).toEqual(['docs']);
    root.querySelector<HTMLElement>('[role="treeitem"][data-id="fotos"] [data-mk-tree-row]')!.click();
    expect(explorer.folder).toBe('fotos');
  });

  test('selecting: click, Ctrl adds, Shift takes a range, Ctrl+A, Escape; arrows move it', () => {
    const root = host();
    const onSelectionChange = vi.fn();
    const explorer = createFileExplorer(root, { files: FILES, folder: 'docs', onSelectionChange });
    fireEvent.click(item(root, 'facturas'));
    expect(explorer.selection).toEqual(['facturas']);
    fireEvent.click(item(root, 'cv'), { ctrlKey: true });
    expect(explorer.selection.sort()).toEqual(['cv', 'facturas']);
    fireEvent.click(item(root, 'carta'), { shiftKey: true });
    expect(explorer.selection).toEqual(['carta', 'cv']);
    expect(root.querySelector('[data-mk-fx-note]')!.textContent).toBe('2 seleccionados · 203 KB');
    key(root, { key: 'a', ctrlKey: true });
    expect(explorer.selection.length).toBe(3);
    key(root, { key: 'Escape' });
    expect(explorer.selection).toEqual([]);
    item(root, 'facturas').focus();
    key(root, { key: 'ArrowDown' });
    expect(explorer.selection).toEqual(['carta']);
    key(root, { key: 'ArrowDown', shiftKey: true });
    expect(explorer.selection).toEqual(['carta', 'cv']);
    expect(onSelectionChange).toHaveBeenLastCalledWith(['carta', 'cv']);
    fireEvent.click(root.querySelector('[data-mk-fx-pane]')!);
    expect(explorer.selection).toEqual([]);
  });

  test('a new folder gets a free name and asks for its own; a taken name shakes and stays', () => {
    const root = host();
    const onChange = vi.fn();
    const explorer = createFileExplorer(root, { files: [{ id: 'a', name: 'Nueva carpeta', children: [] }], onChange });
    const id = explorer.createFolder()!;
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Array), { type: 'create', id, parent: '/' });
    const input = root.querySelector<HTMLInputElement>('[data-mk-fx-rename]')!;
    expect(input.value).toBe('Nueva carpeta (2)');
    expect(document.activeElement).toBe(input);
    input.value = 'nueva carpeta';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('[data-mk-fx-note]')!.textContent).toBe('Ya existe «nueva carpeta» en esta carpeta');
    input.value = 'Presupuestos';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(root.querySelector('[data-mk-fx-rename]')).toBeNull();
    expect(names(root)).toEqual(['Nueva carpeta', 'Presupuestos']);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Array), { type: 'rename', id, name: 'Presupuestos' });
    expect(document.activeElement).toBe(item(root, id));
  });

  test('F2 renames the name without its extension; Escape keeps the old one', () => {
    const root = host();
    const explorer = createFileExplorer(root, { files: FILES, folder: 'docs' });
    item(root, 'carta').focus();
    key(root, { key: 'F2' });
    const input = root.querySelector<HTMLInputElement>('[data-mk-fx-rename]')!;
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 5]);
    input.value = 'Otra.docx';
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(names(root)).toContain('Carta.docx');
    explorer.rename('carta', 'Aviso.docx');
    expect(names(root)).toEqual(['Facturas', 'Aviso.docx', 'Currículum.pdf']);
  });

  test('Supr deletes the selection and the focus goes to the next one', () => {
    const root = host();
    const onChange = vi.fn();
    const explorer = createFileExplorer(root, { files: FILES, folder: 'docs', onChange });
    fireEvent.click(item(root, 'carta'));
    key(root, { key: 'Delete' });
    expect(names(root)).toEqual(['Facturas', 'Currículum.pdf']);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Array), { type: 'delete', ids: ['carta'] });
    expect(document.activeElement).toBe(item(root, 'cv'));
    expect(explorer.files[0]!.children!.map((entry) => entry.id)).toEqual(['cv', 'facturas']);
  });

  test('moving: not into itself, cut and paste with the keyboard, the tree follows', () => {
    const root = host();
    const onChange = vi.fn();
    const explorer = createFileExplorer(root, { files: FILES, onChange });
    explorer.move(['docs'], 'facturas');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(item(root, 'notas'));
    key(root, { key: 'x', ctrlKey: true });
    expect(item(root, 'notas').hasAttribute('data-mk-fx-cut')).toBe(true);
    explorer.open('fotos');
    item(root, 'playa').focus();
    key(root, { key: 'v', ctrlKey: true });
    expect(names(root)).toEqual(['notas.txt', 'Playa.jpg']);
    expect(explorer.selection).toEqual(['notas']);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Array), { type: 'move', ids: ['notas'], to: 'fotos' });
    explorer.move(['docs'], 'fotos');
    expect(root.querySelector('[role="treeitem"][data-id="docs"]')!.parentElement!.closest('[role="treeitem"]')!.getAttribute('data-id')).toBe('fotos');
    expect(names(root)).toEqual(['Documentos', 'notas.txt', 'Playa.jpg']);
  });

  test('views, sorting and opening files', () => {
    const root = host();
    const onOpen = vi.fn();
    const explorer = createFileExplorer(root, { files: FILES, folder: 'docs', onOpen });
    const grid = root.querySelector<HTMLButtonElement>('[role="radio"][data-view="grid"]')!;
    grid.click();
    expect(explorer.view).toBe('grid');
    expect(root.getAttribute('data-mk-view')).toBe('grid');
    expect(grid.getAttribute('aria-checked')).toBe('true');
    expect(root.querySelector<HTMLElement>('[data-mk-fx-head]')!.hidden).toBe(true);
    explorer.setView('list');
    const size = root.querySelector<HTMLButtonElement>('[data-mk-fx-head] [data-sort="size"]')!;
    size.click();
    size.click();
    expect(size.getAttribute('aria-label')).toBe('Tamaño, orden descendente');
    expect(names(root)).toEqual(['Facturas', 'Currículum.pdf', 'Carta.docx']);
    fireEvent.dblClick(item(root, 'cv'));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'cv', name: 'Currículum.pdf' }));
    explorer.open('f1');
    expect(explorer.folder).toBe('facturas');
    expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'f1' }));
  });

  test('read only: no tools to change, no renaming or deleting', () => {
    const root = host();
    const explorer = createFileExplorer(root, { files: FILES, readOnly: true, tree: false });
    expect(root.querySelector('[data-mk-fx-tool="new"]')).toBeNull();
    expect(root.querySelector('[data-mk-fx-side]')).toBeNull();
    fireEvent.click(item(root, 'notas'));
    key(root, { key: 'Delete' });
    key(root, { key: 'F2' });
    expect(names(root)).toContain('notas.txt');
    expect(root.querySelector('[data-mk-fx-rename]')).toBeNull();
    expect(explorer.createFolder()).toBeNull();
  });

  test('React: changes come back through onChange; new files from the app replace the shown ones', () => {
    const onChange = vi.fn();
    const view = render(<FileExplorer files={FILES} onChange={onChange} />);
    const root = view.container.firstElementChild!;
    fireEvent.click(item(root, 'notas'));
    key(root, { key: 'Delete' });
    const next = onChange.mock.calls.at(-1)![0] as FileEntry[];
    view.rerender(<FileExplorer files={next} onChange={onChange} />);
    expect(names(root)).toEqual(['Documentos', 'Fotos']);
    view.rerender(<FileExplorer files={[...next, { id: 'n', name: 'Nuevo.txt' }]} onChange={onChange} />);
    expect(names(root)).toEqual(['Documentos', 'Fotos', 'Nuevo.txt']);
  });
});

describe('json viewer', () => {
  const DATA = {
    user: { name: 'Ana', age: 31, admin: true, manager: null, roles: ['editor', 'diseño'], color: '#7c5cff' },
    'con espacio': [],
    total: 1250.5,
  };
  const row = (root: Element, path: string) => root.querySelector<HTMLElement>(`[role="treeitem"][data-id='${path}']`)!;
  const text = (root: Element, path: string) => row(root, path).querySelector(':scope > [data-mk-tree-row] [data-mk-tree-label]')!.textContent;
  let writeText: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  });

  test('the path below appears out of a blur and slides when the selection changes', async () => {
    media.reduced = false;
    const { gsap } = await import('../../src/core/gsap');
    const root = host('<div class="mk-json-viewer"></div>');
    createJsonViewer(root, { data: DATA, expandDepth: 2 });
    const foot = root.querySelector<HTMLElement>('[data-mk-jv-path]')!.parentElement!;
    row(root, '$.total').click();
    expect(foot.hidden).toBe(false);
    expect(gsap.getTweensOf(foot).length).toBeGreaterThan(0);
    for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
    row(root, '$.user').click();
    const path = root.querySelector<HTMLElement>('[data-mk-jv-path]')!;
    expect(path.textContent).toBe('$.user');
    expect(gsap.getTweensOf(path).length).toBeGreaterThan(0);
  });

  test('paths', () => {
    expect([jsonPath('$', 'user'), jsonPath('$.user', 'roles'), jsonPath('$.user.roles', 0), jsonPath('$', 'con espacio')]).toEqual(['$.user', '$.user.roles', '$.user.roles[0]', '$["con espacio"]']);
  });

  test('keys, values by type, summaries; levels open by expandDepth; destroy restores authored JSON', () => {
    const root = host('<div class="mk-json-viewer">{"a":1}</div>');
    createJsonViewer(root, { data: DATA, expandDepth: 2 }).destroy();
    expect(root.outerHTML).toBe('<div class="mk-json-viewer">{"a":1}</div>');
    const viewer = createJsonViewer(root, { data: DATA, expandDepth: 2 });
    expect([...root.querySelectorAll('[role="treeitem"][aria-level="1"]')].map((item) => item.getAttribute('data-id'))).toEqual(['$.user', '$["con espacio"]', '$.total']);
    expect(text(root, '$.user')).toBe('user:{ }6 claves');
    expect(row(root, '$.user').getAttribute('aria-expanded')).toBe('true');
    expect(row(root, '$.user.roles').getAttribute('aria-expanded')).toBe('false');
    expect(text(root, '$["con espacio"]')).toBe('con espacio:[ ]vacía');
    expect(text(root, '$.user.name')).toBe('name:"Ana"');
    expect(row(root, '$.user.age').querySelector('[data-mk-jv-value]')!.getAttribute('data-mk-jv-value')).toBe('number');
    expect(row(root, '$.user.admin').querySelector('[data-mk-jv-value="boolean"]')!.textContent).toBe('true');
    expect(row(root, '$.user.manager').querySelector('[data-mk-jv-value="null"]')!.textContent).toBe('null');
    expect(row(root, '$.user.color').querySelector<HTMLElement>('[data-mk-jv-swatch]')!.style.background).toBeTruthy();
    expect(text(root, '$.user.roles[1]')).toBe('1:"diseño"');
    viewer.destroy();
    const authored = host('<div><script type="application/json">{"ok":[1,2]}</script></div>');
    const read = createJsonViewer(authored, { rootName: 'respuesta' });
    expect(read.data).toEqual({ ok: [1, 2] });
    expect(text(authored, '$')).toBe('respuesta:{ }1 clave');
  });

  test('copying: the row button, Ctrl+C on a row, the whole JSON; the check pops; the row is not selected', async () => {
    const root = host('<div></div>');
    const onCopy = vi.fn();
    const onSelect = vi.fn();
    createJsonViewer(root, { data: DATA, expandDepth: 2, onCopy, onSelect });
    const button = row(root, '$.user.name').querySelector<HTMLButtonElement>('[data-mk-jv-copy]')!;
    button.click();
    await vi.waitFor(() => expect(onCopy).toHaveBeenCalledWith('Ana', '$.user.name'));
    expect(writeText).toHaveBeenLastCalledWith('Ana');
    expect(button.hasAttribute('data-mk-copied')).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
    row(root, '$.user.roles').focus();
    fireEvent.keyDown(row(root, '$.user.roles'), { key: 'c', ctrlKey: true });
    await vi.waitFor(() => expect(writeText).toHaveBeenLastCalledWith('[\n  "editor",\n  "diseño"\n]'));
    root.querySelector<HTMLButtonElement>('[data-mk-jv-tool="copy"]')!.click();
    await vi.waitFor(() => expect(onCopy).toHaveBeenLastCalledWith(JSON.stringify(DATA, null, 2), '$'));
  });

  test('selecting shows the path; the search marks keys and values; expand and collapse all', () => {
    const root = host('<div></div>');
    const onSelect = vi.fn();
    const viewer = createJsonViewer(root, { data: DATA, search: true, onSelect });
    expect(row(root, '$.user').getAttribute('aria-expanded')).toBe('false');
    root.querySelector<HTMLButtonElement>('[data-mk-jv-tool="expand"]')!.click();
    expect(row(root, '$.user.roles').getAttribute('aria-expanded')).toBe('true');
    root.querySelector<HTMLButtonElement>('[data-mk-jv-tool="collapse"]')!.click();
    expect(row(root, '$.user').getAttribute('aria-expanded')).toBe('false');
    const input = root.querySelector<HTMLInputElement>('[data-mk-jv-search]')!;
    input.value = 'disen';
    fireEvent.input(input);
    expect(row(root, '$.user.roles[1]').hidden).toBe(false);
    expect(row(root, '$.total').hidden).toBe(true);
    expect(row(root, '$.user.roles[1]').querySelector('mark')!.textContent).toBe('diseñ');
    viewer.filter('');
    row(root, '$.total').querySelector<HTMLElement>('[data-mk-tree-row]')!.click();
    expect(onSelect).toHaveBeenCalledWith('$.total', 1250.5);
    expect(root.querySelector('[data-mk-jv-path]')!.textContent).toBe('$.total');
  });

  test('new data keeps what was open and marks what changed and what is new', () => {
    const root = host('<div></div>');
    const viewer = createJsonViewer(root, { data: DATA, expandDepth: 2 });
    viewer.setData({ ...DATA, user: { ...DATA.user, age: 32, city: 'Monterrey' } });
    expect(row(root, '$.user').getAttribute('aria-expanded')).toBe('true');
    expect(row(root, '$.user.age').querySelector('[data-mk-jv-value]')!.hasAttribute('data-mk-jv-changed')).toBe(true);
    expect(row(root, '$.user.name').querySelector('[data-mk-jv-value]')!.hasAttribute('data-mk-jv-changed')).toBe(false);
    expect(row(root, '$.user.city').querySelector('[data-mk-tree-row]')!.hasAttribute('data-mk-jv-added')).toBe(true);
    expect(root.querySelector(':scope > [role="status"]')!.textContent).toBe('1 valor cambió, 1 clave nueva');
  });

  test('React: new data goes in place', () => {
    const view = render(<JsonViewer data={{ a: 1 }} />);
    view.rerender(<JsonViewer data={{ a: 2 }} />);
    expect(view.container.querySelector('[data-mk-jv-value="number"]')!.textContent).toBe('2');
    expect(view.container.querySelector('[data-mk-jv-value="number"]')!.hasAttribute('data-mk-jv-changed')).toBe(true);
  });
});
