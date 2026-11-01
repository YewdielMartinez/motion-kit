import { afterEach, expect, test, vi } from 'vitest';
import { createRef, useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DrilldownMenu, type DrilldownMenuHandle } from '../../src/components/drilldown-menu/react';
import type { DrilldownMenuItem } from '../../src/components/drilldown-menu/engine';
import { media } from '../setup';

const items: DrilldownMenuItem[] = [{ id: 'tools', label: 'Tools', children: [{ id: 'export', label: 'Export', children: [{ id: 'pdf', label: 'PDF' }] }] }];
afterEach(() => { cleanup(); media.reduced = false; });

test('runtime children and HTML cannot replace the live navigation panel', () => {
  media.reduced = true;
  const view = render(<DrilldownMenu items={items} {...({ children: 'Caption' } as unknown as import('../../src/components/drilldown-menu/react').DrilldownMenuProps)} />);
  const menu = view.container.querySelector('[role="menu"]');
  view.rerender(<DrilldownMenu items={items} {...({ dangerouslySetInnerHTML: { __html: '<p>Injected</p>' } } as unknown as import('../../src/components/drilldown-menu/react').DrilldownMenuProps)} />);
  expect(view.container.querySelector('[role="menu"]')).toBe(menu);
  expect(view.container.textContent).not.toContain('Injected');
  fireEvent.click(screen.getByRole('menuitem', { name: 'Tools' }));
  expect(screen.getByRole('menu', { name: 'Tools' })).toBeTruthy();
});

test('the breadcrumb appears below the root, where the heading already names the level', () => {
  media.reduced = true;
  const view = render(<DrilldownMenu items={items} />);
  const breadcrumb = view.container.querySelector<HTMLElement>('[data-mk-drilldown-breadcrumb]')!;
  expect(breadcrumb.hidden).toBe(true);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Tools' }));
  expect(breadcrumb.hidden).toBe(false);
});

test('React keeps uncontrolled navigation on updates and uses the latest callback', () => {
  media.reduced = true;
  const first = vi.fn();
  const second = vi.fn();
  const ref = createRef<DrilldownMenuHandle>();
  const result = render(<DrilldownMenu ref={ref} items={items} defaultPath={['tools', 'export']} onSelect={first} />);
  expect(screen.getByRole('menu', { name: 'Export' })).toBeTruthy();
  result.rerender(<DrilldownMenu ref={ref} items={items} onSelect={second} label="Commands" />);
  fireEvent.click(screen.getByRole('menuitem', { name: 'PDF' }));
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledExactlyOnceWith({ id: 'pdf', label: 'PDF' }, ['tools', 'export', 'pdf']);
  result.rerender(<DrilldownMenu ref={ref} items={[]} onSelect={second} />);
  expect(screen.getByRole('status').textContent).toBe('No actions available');
  expect(screen.queryByRole('menuitem')).toBeNull();
  result.unmount();
  expect(result.container.childNodes).toHaveLength(0);
});

test('controlled paths accept parent updates and return to root', () => {
  media.reduced = true;
  function Controlled() {
    const [path, setPath] = useState<string[]>([]);
    return <><DrilldownMenu items={items} path={path} onPathChange={setPath} /><output>{path.join('/')}</output></>;
  }
  render(<Controlled />);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Tools' }));
  expect(screen.getByRole('menu', { name: 'Tools' })).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('tools');
  fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
  expect(screen.getByRole('menu', { name: 'Export' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
  expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
});

test('a controlled parent can decline navigation and imperative methods are available', () => {
  media.reduced = true;
  const changed = vi.fn();
  const ref = createRef<DrilldownMenuHandle>();
  const result = render(<DrilldownMenu ref={ref} items={items} path={[]} onPathChange={changed} />);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Tools' }));
  expect(changed).toHaveBeenCalledWith(['tools']);
  expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
  expect(ref.current?.open).toBeTypeOf('function');
  expect(ref.current?.back).toBeTypeOf('function');
  expect(ref.current?.root).toBeTypeOf('function');
  expect(ref.current?.reset).toBeTypeOf('function');
  result.rerender(<DrilldownMenu ref={ref} items={items} path={['tools', 'export']} />);
  expect(screen.getByRole('menuitem', { name: 'PDF' })).toBeTruthy();
});

test.each([undefined, false])('silent ref.setPath reconciles the controlled path (notify=%s)', (notify) => {
  media.reduced = true;
  const changed = vi.fn();
  const ref = createRef<DrilldownMenuHandle>();
  render(<DrilldownMenu ref={ref} items={items} path={[]} onPathChange={changed} />);
  act(() => ref.current!.setPath(['tools'], notify));
  expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
  expect(changed).not.toHaveBeenCalled();
});

test('notifying ref.setPath requests navigation and still respects controlled acceptance', () => {
  media.reduced = true;
  const changed = vi.fn();
  const ref = createRef<DrilldownMenuHandle>();
  const view = render(<DrilldownMenu ref={ref} items={items} path={[]} onPathChange={changed} />);
  act(() => ref.current!.setPath(['tools'], true));
  expect(changed).toHaveBeenCalledExactlyOnceWith(['tools']);
  expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
  view.rerender(<DrilldownMenu ref={ref} items={items} path={['tools']} onPathChange={changed} />);
  expect(screen.getByRole('menu', { name: 'Tools' })).toBeTruthy();
  expect(changed).toHaveBeenCalledTimes(1);
});

test('simultaneous controlled items/path replacement applies atomically without stale path repairs', () => {
  media.reduced = true;
  const repaired = vi.fn();
  const initial = [{ id: 'a', label: 'A', children: [{ id: 'leaf', label: 'Leaf A' }] }];
  const replacement = [{ id: 'b', label: 'B', children: [{ id: 'leaf', label: 'Leaf B' }] }];
  function Controlled() {
    const [model, setModel] = useState({ items: initial, path: ['a'] });
    return <>
      <DrilldownMenu items={model.items} path={model.path} onPathChange={(path) => {
        repaired(path);
        setModel((current) => ({ ...current, path }));
      }} />
      <button onClick={() => setModel({ items: replacement, path: ['b'] })}>Replace model</button>
      <output data-testid="controlled-path">{model.path.join('/')}</output>
    </>;
  }
  render(<Controlled />);
  expect(screen.getByRole('menu', { name: 'A' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Replace model' }));
  expect(screen.getByRole('menu', { name: 'B' })).toBeTruthy();
  expect(screen.getByRole('menuitem', { name: 'Leaf B' })).toBeTruthy();
  expect(screen.getByTestId('controlled-path').textContent).toBe('b');
  expect(repaired).not.toHaveBeenCalled();
});

test('uncontrolled data replacement still reports its repaired path', () => {
  media.reduced = true;
  const changed = vi.fn();
  const view = render(<DrilldownMenu items={items} defaultPath={['tools']} onPathChange={changed} />);
  view.rerender(<DrilldownMenu items={[]} defaultPath={['tools']} onPathChange={changed} />);
  expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
  expect(changed).toHaveBeenCalledExactlyOnceWith([]);
});
