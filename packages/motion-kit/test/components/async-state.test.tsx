import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import * as engine from '../../src/components/async-state/engine';
import { createAsyncState } from '../../src/components/async-state/engine';
import { AsyncState, type AsyncStateHandle } from '../../src/components/async-state/react';
import { defineAsyncState, type MkAsyncStateElement } from '../../src/components/async-state/element';

vi.mock('../../src/components/async-state/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/async-state/engine')>();
  return { ...actual, createAsyncState: vi.fn(actual.createAsyncState) };
});
const factory = vi.mocked(engine.createAsyncState);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  media.reduced = false;
  vi.useRealTimers();
  vi.restoreAllMocks();
  factory.mockClear();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const SLOTS = '<div class="mk-async-state"><div slot="loading" id="l">Cargando mis cosas</div><div slot="error" id="e">Falló</div><ul data-mk-state="empty" id="m">Nada</ul><p id="c1">Uno</p><p id="c2">Dos</p></div>';
const rootOf = (html = SLOTS) => mount(html).firstElementChild as HTMLElement;
const panel = (root: Element, name: string) => root.querySelector<HTMLElement>(`:scope > [data-mk-panel="${name}"]`);
const shown = (root: Element) => [...root.querySelectorAll<HTMLElement>(':scope > [data-mk-panel]')].filter((el) => !el.hidden).map((el) => el.dataset.mkPanel);

/** jsdom lays nothing out: every element is 80 px tall unless it has an inline height (as in a browser). */
function layOut() {
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return parseFloat(this.style.height) || 80;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 300 });
}
const unLayOut = () => {
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetHeight;
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetWidth;
};

describe('async-state: panels', () => {
  test('slotted children are the panels and the rest is the content; destroy() restores the markup', () => {
    for (const reduced of [false, true]) {
      media.reduced = reduced;
      const root = rootOf();
      const before = root.outerHTML;
      const state = createAsyncState(root, { state: 'loading' });
      expect(panel(root, 'loading')!.id).toBe('l');
      expect(panel(root, 'error')!.id).toBe('e');
      expect(panel(root, 'empty')!.id).toBe('m');
      // The loose children share one content panel.
      expect([...panel(root, 'ready')!.children].map((child) => child.id)).toEqual(['c1', 'c2']);
      state.setState('error');
      state.setState('empty');
      state.setState('ready');
      state.destroy();
      state.destroy();
      expect(root.outerHTML).toBe(before);
    }
  });

  test('only the current panel shows, aria-busy only while loading', () => {
    media.reduced = true;
    const root = rootOf();
    const state = createAsyncState(root, { state: 'ready' });
    expect(shown(root)).toEqual(['ready']);
    expect(root.hasAttribute('aria-busy')).toBe(false);
    expect(root.dataset.mkAsync).toBe('ready');
    for (const next of ['loading', 'error', 'empty'] as const) {
      state.setState(next);
      expect(shown(root)).toEqual([next]);
      expect(root.dataset.mkAsync).toBe(next);
      expect(root.getAttribute('aria-busy')).toBe(next === 'loading' ? 'true' : null);
    }
    state.setState('ready');
    expect(shown(root)).toEqual(['ready']);
    expect(root.hasAttribute('aria-busy')).toBe(false);
  });

  test('a state without a panel gets the kit\'s: skeleton, error with retry, empty-state, built when first shown', () => {
    media.reduced = true;
    const root = rootOf('<div class="mk-async-state"><p>Contenido</p></div>');
    const state = createAsyncState(root, { skeleton: 'card', lines: 2 });
    expect(shown(root)).toEqual(['ready']);
    expect(panel(root, 'loading')).toBeNull();
    state.setState('loading');
    const loading = panel(root, 'loading')!;
    expect(loading.classList.contains('mk-skeleton')).toBe(true);
    expect(loading.querySelector('[data-mk-shape="card"]')).not.toBeNull();
    state.setState('error');
    const error = panel(root, 'error')!;
    expect(error.classList.contains('mk-empty-state')).toBe(true);
    expect(error.querySelector('[data-mk-empty-title]')!.textContent).toBe('No pudimos cargar esto');
    expect(error.querySelector('[data-mk-action="retry"]')!.textContent).toBe('Reintentar');
    expect(error.getAttribute('role')).toBe('none');
    state.setState('empty');
    expect(panel(root, 'empty')!.querySelector('[data-mk-empty-title]')!.textContent).toBe('No hay nada por aquí');
    state.destroy();
    expect(root.outerHTML).toBe('<div class="mk-async-state"><p>Contenido</p></div>');
  });

  test('the wrapper announces each state in one polite status (nothing for the first)', () => {
    media.reduced = true;
    const root = rootOf('<div class="mk-async-state"><p>Contenido</p></div>');
    const state = createAsyncState(root);
    const status = root.querySelector('[data-mk-async-status]')!;
    expect(status.getAttribute('role')).toBe('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('');
    state.setState('loading');
    expect(status.textContent).toBe('Cargando…');
    state.setState('error', { title: 'Sin conexión' });
    expect(status.textContent).toBe('Sin conexión');
    state.setState('empty');
    expect(status.textContent).toBe('No hay nada por aquí');
  });

  test('labels and details write the built panels, in place', () => {
    media.reduced = true;
    const root = rootOf('<div class="mk-async-state"><p>Contenido</p></div>');
    const state = createAsyncState(root, { state: 'error', labels: { errorTitle: 'Falló', retry: 'Otra vez' } });
    const title = () => panel(root, 'error')!.querySelector('[data-mk-empty-title]')!.textContent;
    expect(title()).toBe('Falló');
    expect(panel(root, 'error')!.querySelector('[data-mk-action="retry"]')!.textContent).toBe('Otra vez');
    const same = panel(root, 'error');
    state.setLabels({ errorTitle: 'Error 500', retry: 'Probar' });
    expect(title()).toBe('Error 500');
    expect(panel(root, 'error')).toBe(same);
    state.setState('error', { title: 'Sin red', description: 'Mira el cable.' });
    expect(title()).toBe('Sin red');
    expect(panel(root, 'error')!.querySelector('[data-mk-empty-description]')!.textContent).toBe('Mira el cable.');
  });

  test('variant is a data attribute that changes in place', () => {
    const root = rootOf('<div class="mk-async-state"><p>x</p></div>');
    const state = createAsyncState(root, { variant: 'card' });
    expect(root.dataset.variant).toBe('card');
    state.setVariant('plain');
    expect(root.dataset.variant).toBe('plain');
    state.setVariant('nope' as 'card');
    expect(root.dataset.variant).toBe('plain');
  });
});

describe('async-state: the transition', () => {
  test('the old panel leaves the flow and fades, the height glides, then it all settles', async () => {
    media.reduced = false;
    layOut();
    try {
      const root = rootOf();
      const state = createAsyncState(root, { state: 'loading', duration: 0.1 });
      const changes = vi.fn();
      root.addEventListener('mk:state-change', changes);
      state.setState('ready');
      expect(root.hasAttribute('data-mk-moving')).toBe(true);
      expect(root.style.height).toBe('80px');
      expect(shown(root).sort()).toEqual(['loading', 'ready']);
      const leaving = panel(root, 'loading')!;
      expect(leaving.hasAttribute('data-mk-leaving')).toBe(true);
      expect(leaving.hasAttribute('inert')).toBe(true);
      expect(panel(root, 'ready')!.hasAttribute('data-mk-leaving')).toBe(false);
      expect(changes).toHaveBeenCalledTimes(1);
      await wait(450);
      expect(root.hasAttribute('data-mk-moving')).toBe(false);
      expect(root.style.height).toBe('');
      expect(shown(root)).toEqual(['ready']);
      expect(leaving.hasAttribute('data-mk-leaving')).toBe(false);
      expect(leaving.hasAttribute('inert')).toBe(false);
      expect(leaving.style.opacity).toBe('');
      state.destroy();
    } finally {
      unLayOut();
    }
  });

  test('interrupted: the panel that was arriving fades out, the one that was leaving is gone, the height starts where it was', async () => {
    media.reduced = false;
    layOut();
    try {
      const root = rootOf();
      const state = createAsyncState(root, { state: 'loading', duration: 0.1 });
      state.setState('ready');
      root.style.height = '57px';
      state.setState('error');
      expect(panel(root, 'loading')!.hidden).toBe(true);
      expect(panel(root, 'ready')!.hasAttribute('data-mk-leaving')).toBe(true);
      expect(panel(root, 'error')!.hidden).toBe(false);
      expect(root.style.height).toBe('57px');
      expect(state.state).toBe('error');
      await wait(450);
      expect(shown(root)).toEqual(['error']);
      expect(root.style.height).toBe('');
      state.destroy();
    } finally {
      unLayOut();
    }
  });

  test('reduced motion swaps at once: no leaving panel, no inline height', () => {
    media.reduced = true;
    layOut();
    try {
      const root = rootOf();
      const state = createAsyncState(root, { state: 'loading' });
      state.setState('ready');
      expect(shown(root)).toEqual(['ready']);
      expect(root.hasAttribute('data-mk-moving')).toBe(false);
      expect(root.hasAttribute('style')).toBe(false);
      expect(root.querySelector('[data-mk-leaving]')).toBeNull();
    } finally {
      unLayOut();
    }
  });

  test('a wrapper that is not on screen swaps without animating', () => {
    media.reduced = false;
    layOut();
    (HTMLElement.prototype as unknown as { checkVisibility: () => boolean }).checkVisibility = () => false;
    try {
      const root = rootOf();
      const state = createAsyncState(root, { state: 'loading' });
      state.setState('ready');
      expect(root.hasAttribute('data-mk-moving')).toBe(false);
      expect(shown(root)).toEqual(['ready']);
    } finally {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>).checkVisibility;
      unLayOut();
    }
  });

  test('destroy() mid-transition leaves nothing behind', () => {
    media.reduced = false;
    layOut();
    try {
      const root = rootOf();
      const before = root.outerHTML;
      const state = createAsyncState(root, { state: 'loading' });
      state.setState('ready');
      state.destroy();
      expect(root.outerHTML).toBe(before);
    } finally {
      unLayOut();
    }
  });
});

describe('async-state: run()', () => {
  const setup = (options: engine.AsyncStateOptions = {}) => {
    media.reduced = true;
    const root = rootOf('<div class="mk-async-state"><ul data-list></ul></div>');
    return { root, state: createAsyncState(root, options) };
  };

  test('loading while it runs, then ready with the value', async () => {
    const { root, state } = setup();
    let done!: (items: string[]) => void;
    const result = state.run(new Promise<string[]>((resolve) => (done = resolve)));
    expect(state.state).toBe('loading');
    expect(root.getAttribute('aria-busy')).toBe('true');
    done(['a']);
    expect(await result).toEqual({ ok: true, value: ['a'], state: 'ready' });
    expect(state.state).toBe('ready');
  });

  test('an empty array (or isEmpty) ends in empty', async () => {
    const { state } = setup();
    expect((await state.run(Promise.resolve([]))).state).toBe('empty');
    expect((await state.run(Promise.resolve([1]))).state).toBe('ready');
    expect((await state.run(Promise.resolve({ total: 0 }), { isEmpty: (value) => value.total === 0 })).state).toBe('empty');
    expect((await state.run(() => null)).state).toBe('empty');
  });

  test('a failure ends in error and resolves instead of rejecting', async () => {
    const { root, state } = setup();
    const failure = new Error('500');
    const result = await state.run(() => Promise.reject(failure), { errorDetail: (error) => ({ title: (error as Error).message }) });
    expect(result).toEqual({ ok: false, error: failure, state: 'error' });
    expect(state.state).toBe('error');
    expect(panel(root, 'error')!.querySelector('[data-mk-empty-title]')!.textContent).toBe('500');
  });

  test('render() writes the data before the content shows', async () => {
    const { root, state } = setup();
    const seen: string[] = [];
    const list = root.querySelector('[data-list]')!;
    root.addEventListener('mk:state-change', () => seen.push(`${state.state}:${list.children.length}`));
    await state.run(Promise.resolve(['a', 'b']), {
      render: (items) => items.forEach((item) => list.append(Object.assign(document.createElement('li'), { textContent: item }))),
    });
    expect(seen).toEqual(['loading:0', 'ready:2']);
  });

  test('a newer run wins; the older one cannot change the state', async () => {
    const { state } = setup();
    let finishOld!: () => void;
    const old = state.run(new Promise<string[]>((resolve) => (finishOld = () => resolve(['viejo']))));
    const fresh = await state.run(Promise.resolve([]));
    expect(fresh.state).toBe('empty');
    finishOld();
    expect((await old).state).toBe('empty');
    expect(state.state).toBe('empty');
  });

  test('minLoading keeps the loading, and destroy() frees a waiting run', async () => {
    vi.useFakeTimers();
    const { state } = setup({ minLoading: 500 });
    const result = state.run(Promise.resolve(['a']));
    await vi.advanceTimersByTimeAsync(499);
    expect(state.state).toBe('loading');
    await vi.advanceTimersByTimeAsync(1);
    expect((await result).state).toBe('ready');
    const waiting = state.run(Promise.resolve(['b']));
    await vi.advanceTimersByTimeAsync(10);
    // The wait for minLoading is the one timer destroy() takes away (GSAP keeps its own).
    const running = vi.getTimerCount();
    state.destroy();
    expect(vi.getTimerCount()).toBe(running - 1);
    expect((await waiting).ok).toBe(true);
  });

  test('retry: the button runs the last work again; preventDefault leaves it to the app', async () => {
    const onRetry = vi.fn();
    const { root, state } = setup({ onRetry });
    let broken = true;
    const load = vi.fn(() => (broken ? Promise.reject(new Error('x')) : Promise.resolve(['ok'])));
    await state.run(load);
    expect(state.state).toBe('error');
    root.addEventListener('mk:retry', (event) => event.preventDefault(), { once: true });
    panel(root, 'error')!.querySelector<HTMLElement>('[data-mk-action="retry"]')!.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(1);
    broken = false;
    panel(root, 'error')!.querySelector<HTMLElement>('[data-mk-action="retry"]')!.click();
    expect(load).toHaveBeenCalledTimes(2);
    expect(state.state).toBe('loading');
    await wait(0);
    expect(state.state).toBe('ready');
  });

  test('a retry button of your own error panel works with data-mk-retry', async () => {
    media.reduced = true;
    const root = rootOf('<div class="mk-async-state"><div slot="error"><button data-mk-retry>Otra vez</button></div><p>x</p></div>');
    const state = createAsyncState(root);
    const load = vi.fn(() => Promise.reject(new Error('x')));
    await state.run(load);
    root.querySelector<HTMLElement>('[data-mk-retry]')!.click();
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe('async-state: the element', () => {
  test('attributes drive it, run() is a method, and removing it destroys the engine', async () => {
    media.reduced = true;
    defineAsyncState();
    document.body.innerHTML = `<mk-async-state class="mk-async-state" state="loading" variant="card"><p>Hola</p></mk-async-state>`;
    const element = document.querySelector<MkAsyncStateElement>('mk-async-state')!;
    expect(element.state).toBe('loading');
    expect(element.dataset.variant).toBe('card');
    expect(shown(element)).toEqual(['loading']);
    const built = panel(element, 'loading');
    element.setAttribute('state', 'ready');
    element.setAttribute('variant', 'plain');
    expect(shown(element)).toEqual(['ready']);
    expect(panel(element, 'loading')).toBe(built);
    expect((await element.run(Promise.resolve([]))).state).toBe('empty');
    element.remove();
    expect(element.instance).toBeNull();
    expect(element.querySelector('[data-mk-panel="loading"]')).toBeNull();
    expect(element.querySelector('p')!.textContent).toBe('Hola');
  });
});

describe('async-state: React', () => {
  test('renders on the server with the asked state and never throws without optional props', () => {
    const html = renderToString(<AsyncState state="loading" loading={<i>cargando</i>}><b>listo</b></AsyncState>);
    expect(html).toContain('data-mk-ssr-state="loading"');
    expect(html).toContain('data-mk-panel="loading"');
    expect(html).toContain('data-mk-panel="ready"');
    expect(renderToString(<AsyncState />)).toContain('class="mk-async-state"');
  });

  test('your panels are adopted, the state prop drives it, and it changes in place', () => {
    media.reduced = true;
    const onStateChange = vi.fn();
    const view = render(
      <AsyncState state="loading" loading={<i>cargando</i>} error={<u>roto</u>} onStateChange={onStateChange} variant="card">
        <b>listo</b>
      </AsyncState>,
    );
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.dataset.variant).toBe('card');
    expect(shown(root)).toEqual(['loading']);
    view.rerender(
      <AsyncState state="error" loading={<i>cargando</i>} error={<u>roto</u>} onStateChange={onStateChange} variant="plain" duration={0.5}>
        <b>listo</b>
      </AsyncState>,
    );
    expect(shown(root)).toEqual(['error']);
    expect(root.dataset.variant).toBe('plain');
    expect(onStateChange).toHaveBeenCalledWith('error', 'loading');
    expect(factory).toHaveBeenCalledTimes(1);
    // An empty state of the kit is built, since no `empty` was given.
    view.rerender(
      <AsyncState state="empty" loading={<i>cargando</i>} error={<u>roto</u>}>
        <b>listo</b>
      </AsyncState>,
    );
    expect(panel(root, 'empty')!.querySelector('[data-mk-empty-title]')).not.toBeNull();
  });

  test('adding a panel prop rebuilds the engine but keeps the state', () => {
    media.reduced = true;
    const view = render(
      <AsyncState state="empty">
        <b>listo</b>
      </AsyncState>,
    );
    const root = view.container.firstElementChild as HTMLElement;
    expect(shown(root)).toEqual(['empty']);
    view.rerender(
      <AsyncState state="empty" empty={<em>nada de nada</em>}>
        <b>listo</b>
      </AsyncState>,
    );
    expect(factory).toHaveBeenCalledTimes(2);
    expect(shown(root)).toEqual(['empty']);
    expect(panel(root, 'empty')!.textContent).toBe('nada de nada');
  });

  test('the handle runs work and the content is React\'s own', async () => {
    media.reduced = true;
    const ref = createRef<AsyncStateHandle>();
    const view = render(
      <AsyncState ref={ref}>
        <b>listo</b>
      </AsyncState>,
    );
    const root = view.container.firstElementChild as HTMLElement;
    expect(ref.current!.element).toBe(root);
    let result: Awaited<ReturnType<AsyncStateHandle['run']>> | undefined;
    await act(async () => {
      result = await ref.current!.run(Promise.resolve([]));
    });
    expect(result!.state).toBe('empty');
    expect(ref.current!.state).toBe('empty');
    expect(shown(root)).toEqual(['empty']);
    view.unmount();
    expect(root.querySelector('[data-mk-built]')).toBeNull();
  });
});

describe('async-state: the stylesheet', () => {
  const css = readFileSync(resolve(__dirname, '../../src/components/async-state/async-state.css'), 'utf8');

  test('every documented variable is read with today\'s value as its fallback', () => {
    for (const [name, fallback] of [
      ['min-height', '0'],
      ['padding', '0'],
      ['radius', '0'],
      ['bg', 'transparent'],
      ['color', 'inherit'],
      ['padding', '1.25rem'],
      ['radius', 'var(--mk-radius-lg, 24px)'],
      ['bg', 'var(--mk-surface-1)'],
    ]) expect(css, `${name} ${fallback}`).toContain(`var(--mk-async-state-${name}, ${fallback})`);
    expect(css).toContain('--mk-async-state-border, transparent');
    expect(css).toContain('--mk-async-state-border, var(--mk-outline-soft)');
  });

  test('the leaving panel leaves the flow and the wrapper clips while it moves', () => {
    expect(css).toMatch(/\[data-mk-leaving\][^{]*\{[^}]*position: absolute/);
    expect(css).toMatch(/\[data-mk-moving\][^{]*\{[^}]*overflow: clip/);
  });
});

describe('async-state: emptyDetail and blur', () => {
  test('emptyDetail() writes the built-in empty state for that result', async () => {
    media.reduced = true;
    const root = rootOf('<div class="mk-async-state"><p>x</p></div>');
    const state = createAsyncState(root);
    await state.run(Promise.resolve([]), { emptyDetail: () => ({ title: 'Sin tareas', actions: [{ id: 'reload', label: 'Cargar de nuevo' }] }) });
    const empty = panel(root, 'empty')!;
    expect(empty.querySelector('[data-mk-empty-title]')!.textContent).toBe('Sin tareas');
    const seen = vi.fn();
    root.addEventListener('mk:action', (event) => seen((event as CustomEvent<{ id: string }>).detail.id));
    empty.querySelector<HTMLElement>('[data-mk-action="reload"]')!.click();
    expect(seen).toHaveBeenCalledWith('reload');
  });

  test('setBlur() and the element attributes keep the state when the panels rebuild', () => {
    media.reduced = true;
    defineAsyncState();
    document.body.innerHTML = '<mk-async-state class="mk-async-state" state="loading" skeleton="text"><p>x</p></mk-async-state>';
    const element = document.querySelector<MkAsyncStateElement>('mk-async-state')!;
    element.setAttribute('blur', '12');
    expect(element.instance).not.toBeNull();
    element.setState('empty');
    element.setAttribute('skeleton', 'card');
    expect(element.state).toBe('empty');
  });
});
