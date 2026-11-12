import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createCommandSearch, type CommandItem } from '../../src/components/command-search/engine';
import { CommandSearch } from '../../src/components/command-search/react';
import { defineCommandSearch } from '../../src/components/command-search/element';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const ITEMS: CommandItem[] = [
  { id: 'charts', label: 'Charts', group: 'Páginas' },
  { id: 'chart', label: 'Chart', group: 'Componentes' },
  { id: 'calendar', label: 'Calendario', group: 'Componentes', keywords: ['fechas'] },
];
const SERVER: CommandItem[] = [
  { id: 'p3', label: 'Paciente Zoe' },
  { id: 'p1', label: 'Ana María' },
  { id: 'p2', label: 'Mario Ruiz' },
];

const host = () => mount('<div><button data-mk-command-open>Buscar</button></div>').firstElementChild as HTMLElement;
const field = (root: HTMLElement) => root.querySelector<HTMLInputElement>('[role="combobox"]')!;
const type = (root: HTMLElement, text: string) => {
  field(root).value = text;
  fireEvent.input(field(root));
};
const labels = (root: ParentNode) => [...root.querySelectorAll('[data-mk-command-label]')].map((label) => label.textContent);
const activeLabel = (root: HTMLElement) => root.querySelector('[role="option"][aria-selected="true"] [data-mk-command-label]')?.textContent;

describe('command search: the app hears the query', () => {
  test('onQueryChange and mk:query fire on every change; a reopen reports the cleared query', () => {
    const root = host();
    const heard: string[] = [];
    const events: string[] = [];
    root.addEventListener('mk:query', (event) => events.push((event as CustomEvent).detail.query));
    const search = createCommandSearch(root, { items: ITEMS, onQueryChange: (query) => heard.push(query) });
    search.open();
    expect(heard).toEqual([]);
    type(root, 'c');
    type(root, 'ca');
    expect(heard).toEqual(['c', 'ca']);
    expect(events).toEqual(['c', 'ca']);
    expect(search.query).toBe('ca');
    search.close();
    search.open();
    expect(heard).toEqual(['c', 'ca', '']);
    search.destroy();
  });

  test('debounce waits for quiet typing; close and destroy drop a pending call', () => {
    vi.useFakeTimers();
    const root = host();
    const heard = vi.fn();
    const search = createCommandSearch(root, { items: ITEMS, debounce: 200, onQueryChange: heard });
    search.open();
    type(root, 'a');
    vi.advanceTimersByTime(100);
    type(root, 'an');
    vi.advanceTimersByTime(199);
    expect(heard).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenLastCalledWith('an');
    // Filtering does not wait for the debounce.
    type(root, 'cal');
    expect(labels(root)).toEqual(['Calendario']);
    search.close();
    vi.advanceTimersByTime(500);
    expect(heard).toHaveBeenCalledTimes(1);
    search.open();
    expect(heard).toHaveBeenLastCalledWith('');
    type(root, 'z');
    search.destroy();
    vi.advanceTimersByTime(500);
    expect(heard).toHaveBeenCalledTimes(2);
  });
});

describe('command search: loading', () => {
  test('setLoading shows the spinner state, skeleton rows instead of the empty state and aria-busy', () => {
    const root = host();
    const search = createCommandSearch(root, { items: [], filter: false });
    search.open();
    const dialog = root.querySelector('dialog')!;
    const list = root.querySelector('[role="listbox"]')!;
    const empty = root.querySelector<HTMLElement>('[data-mk-command-empty]')!;
    const skeleton = root.querySelector<HTMLElement>('[data-mk-command-skeleton]')!;
    const status = root.querySelector('[role="status"]')!;
    expect(empty.hidden).toBe(false);
    expect(skeleton.hidden).toBe(true);
    expect(list.hasAttribute('aria-busy')).toBe(false);
    search.setLoading(true);
    expect(search.loading).toBe(true);
    expect(dialog.hasAttribute('data-mk-loading')).toBe(true);
    expect(root.querySelector('[data-mk-command-spinner]')).not.toBeNull();
    expect(list.getAttribute('aria-busy')).toBe('true');
    expect(empty.hidden).toBe(true);
    expect(skeleton.hidden).toBe(false);
    expect(skeleton.querySelectorAll('[data-mk-command-bone-row]').length).toBe(3);
    expect(status.textContent).toBe('Buscando…');
    // Results arriving while still loading: they show, the skeleton goes.
    search.setItems(SERVER);
    expect(skeleton.hidden).toBe(true);
    expect(labels(root).length).toBe(3);
    search.setItems([]);
    search.setLoading(false);
    expect(dialog.hasAttribute('data-mk-loading')).toBe(false);
    expect(list.hasAttribute('aria-busy')).toBe(false);
    expect(empty.hidden).toBe(false);
    expect(status.textContent).toBe('Sin resultados');
    search.destroy();
    expect(root.hasAttribute('data-mk-loading')).toBe(false);
  });

  test('the loading option starts busy without a "no results" moment', () => {
    const root = host();
    const search = createCommandSearch(root, { items: [], loading: true });
    search.open();
    expect(root.querySelector<HTMLElement>('[data-mk-command-empty]')!.hidden).toBe(true);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Buscando…');
    search.destroy();
  });
});

describe('command search: server results (filter: false)', () => {
  test('items are shown as given, in order, unmarked by default; highlight marks them', () => {
    const root = host();
    const search = createCommandSearch(root, { items: SERVER, filter: false });
    search.open();
    type(root, 'mar');
    // 'Paciente Zoe' does not match 'mar' but the server said so: it stays, first.
    expect(labels(root)).toEqual(['Paciente Zoe', 'Ana María', 'Mario Ruiz']);
    expect(root.querySelector('mark')).toBeNull();
    search.destroy();

    const marked = createCommandSearch(root, { items: SERVER, filter: false, highlight: true });
    marked.open();
    type(root, 'mar');
    expect([...root.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['Mar', 'Mar']);
    marked.destroy();
  });

  test('setItems keeps the query, the focus and the active result (by id); a gone result falls back to the first', () => {
    const root = host();
    const search = createCommandSearch(root, { items: SERVER, filter: false });
    search.open();
    type(root, 'ma');
    const input = field(root);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(activeLabel(root)).toBe('Ana María');
    search.setItems([{ id: 'p9', label: 'Marta Gil' }, ...SERVER]);
    expect(input.value).toBe('ma');
    expect(document.activeElement).toBe(input);
    expect(labels(root)).toEqual(['Marta Gil', 'Paciente Zoe', 'Ana María', 'Mario Ruiz']);
    expect(activeLabel(root)).toBe('Ana María');
    expect(input.getAttribute('aria-activedescendant')).toBe(root.querySelector('[aria-selected="true"]')!.id);
    search.setItems([{ id: 'p2', label: 'Mario Ruiz' }]);
    expect(activeLabel(root)).toBe('Mario Ruiz');
    // A new query starts at the top again.
    search.setItems(SERVER);
    fireEvent.keyDown(input, { key: 'End' });
    type(root, 'mar');
    expect(activeLabel(root)).toBe('Paciente Zoe');
    search.destroy();
  });
});

describe('command search: labels', () => {
  test('labels replace the Spanish texts', () => {
    const root = host();
    const search = createCommandSearch(root, {
      items: ITEMS,
      labels: { results: 'Results', count: '{count} results', loading: 'Searching…', navigate: 'Navigate', select: 'Select' },
    });
    search.open();
    expect(root.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('Results');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('3 results');
    expect(root.querySelector('[data-mk-command-footer]')!.textContent).toContain('Navigate');
    expect(root.querySelector('[data-mk-command-footer]')!.textContent).toContain('Select');
    search.setLoading(true);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Searching…');
    search.destroy();
  });
});

describe('command search: React', () => {
  test('a new array with the same items does not rebuild the rows; new items keep the query and the focus', () => {
    const view = render(<CommandSearch items={[...SERVER]} filter={false} />);
    act(() => view.getByRole('button').click());
    const input = view.baseElement.querySelector<HTMLInputElement>('[role="combobox"]')!;
    act(() => {
      input.value = 'mar';
      fireEvent.input(input);
    });
    const first = view.baseElement.querySelector('[role="option"]');
    view.rerender(<CommandSearch items={SERVER.map((item) => ({ ...item }))} filter={false} />);
    expect(view.baseElement.querySelector('[role="option"]')).toBe(first);
    view.rerender(<CommandSearch items={SERVER.slice(1)} filter={false} />);
    expect(labels(view.baseElement)).toEqual(['Ana María', 'Mario Ruiz']);
    expect(view.baseElement.querySelector<HTMLInputElement>('[role="combobox"]')).toBe(input);
    expect(input.value).toBe('mar');
    expect(document.activeElement).toBe(input);
    view.unmount();
  });

  test('a simulated server search: onQueryChange → loading → results, all in place', () => {
    vi.useFakeTimers();
    const all = [...SERVER, { id: 'p4', label: 'Marco Sol' }];
    function App() {
      const [results, setResults] = useState<CommandItem[]>([]);
      const [loading, setLoading] = useState(false);
      return (
        <CommandSearch
          items={results}
          filter={false}
          loading={loading}
          debounce={150}
          onQueryChange={(query) => {
            setLoading(true);
            setTimeout(() => {
              setResults(query ? all.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())) : []);
              setLoading(false);
            }, 300);
          }}
        />
      );
    }
    const view = render(<App />);
    act(() => view.getByRole('button').click());
    const dialog = view.baseElement.querySelector('dialog')!;
    const input = view.baseElement.querySelector<HTMLInputElement>('[role="combobox"]')!;
    act(() => {
      input.value = 'mar';
      fireEvent.input(input);
    });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(dialog.hasAttribute('data-mk-loading')).toBe(true);
    expect(view.baseElement.querySelector<HTMLElement>('[data-mk-command-empty]')!.hidden).toBe(true);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(view.baseElement.querySelector('dialog')).toBe(dialog);
    expect(dialog.hasAttribute('data-mk-loading')).toBe(false);
    expect(labels(view.baseElement)).toEqual(['Ana María', 'Mario Ruiz', 'Marco Sol']);
    expect(input.value).toBe('mar');
    expect(document.activeElement).toBe(input);
    view.unmount();
  });
});

describe('command search: element', () => {
  test('the loading attribute updates in place', () => {
    defineCommandSearch();
    const holder = mount(`<mk-command-search items='[{"id":"a","label":"Ana"}]' filter="false"><button data-mk-command-open>Buscar</button></mk-command-search>`);
    const element = holder.querySelector('mk-command-search') as HTMLElement & { instance: { open(): void; loading: boolean } };
    element.instance.open();
    const dialog = element.querySelector('dialog')!;
    element.setAttribute('loading', '');
    expect(element.querySelector('dialog')).toBe(dialog);
    expect(element.instance.loading).toBe(true);
    element.removeAttribute('loading');
    expect(element.instance.loading).toBe(false);
  });
});
