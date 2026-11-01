import { afterEach, expect, test, vi } from 'vitest';
import { createRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DrilldownMenu, type DrilldownMenuHandle } from '../../src/components/drilldown-menu/react';
import type { DrilldownMenuItem } from '../../src/components/drilldown-menu/engine';
import { media } from '../setup';

const items: DrilldownMenuItem[] = [{ id: 'tools', label: 'Tools', children: [{ id: 'export', label: 'Export', children: [{ id: 'pdf', label: 'PDF' }] }] }];
afterEach(() => { cleanup(); media.reduced = false; });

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
