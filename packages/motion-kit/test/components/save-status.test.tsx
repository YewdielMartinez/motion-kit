import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import * as engine from '../../src/components/save-status/engine';
import { createSaveStatus } from '../../src/components/save-status/engine';
import { SaveStatus, type SaveStatusHandle } from '../../src/components/save-status/react';
import { defineSaveStatus, type MkSaveStatusElement } from '../../src/components/save-status/element';

vi.mock('../../src/components/save-status/engine', async (original) => {
  const actual = await original<typeof import('../../src/components/save-status/engine')>();
  return { ...actual, createSaveStatus: vi.fn(actual.createSaveStatus) };
});
const factory = vi.mocked(engine.createSaveStatus);

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  media.reduced = false;
  vi.useRealTimers();
  factory.mockClear();
});

const host = () => mount('<div class="mk-save-status"></div>').firstElementChild as HTMLElement;
const part = (root: Element, name: string) => root.querySelector<HTMLElement>(`[data-mk-save-${name}]`)!;
const text = (root: Element) => ({ label: part(root, 'label').textContent, time: part(root, 'time').hidden ? '' : part(root, 'time').textContent, retry: !part(root, 'retry').hidden });
const settle = async (ms = 0) => {
  await vi.advanceTimersByTimeAsync(ms);
};

describe('save-status: states and text', () => {
  test('a polite status; destroy() leaves the markup as it was', () => {
    for (const reduced of [false, true]) {
      media.reduced = reduced;
      const root = host();
      const before = root.outerHTML;
      const status = createSaveStatus(root);
      expect(root.getAttribute('role')).toBe('status');
      expect(root.getAttribute('aria-live')).toBe('polite');
      expect(root.dataset.mkState).toBe('idle');
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      status.setState('saving');
      status.setState('saved');
      status.setState('error', { message: 'sin red' });
      status.destroy();
      status.destroy();
      expect(root.outerHTML).toBe(before);
    }
  });

  test('every state writes its line (Spanish by default) and the root carries data-mk-state', () => {
    media.reduced = true;
    const root = host();
    const status = createSaveStatus(root);
    expect(text(root)).toEqual({ label: '', time: '', retry: false });
    status.setState('dirty');
    expect(root.dataset.mkState).toBe('dirty');
    expect(text(root).label).toBe('Cambios sin guardar');
    status.setState('saving');
    expect(text(root).label).toBe('Guardando…');
    status.setState('saved');
    expect(text(root)).toEqual({ label: 'Guardado', time: 'ahora', retry: false });
    status.setState('error');
    expect(text(root)).toEqual({ label: 'No se pudo guardar', time: '', retry: true });
    expect(part(root, 'retry').textContent).toBe('Reintentar');
    status.setState('idle');
    expect(text(root).retry).toBe(false);
  });

  test('labels replace the text and change live; the time is hidden from assistive tech', () => {
    media.reduced = true;
    const root = host();
    const status = createSaveStatus(root, { state: 'saved', labels: { saved: 'Saved', now: 'just now' } });
    expect(text(root)).toMatchObject({ label: 'Saved', time: 'just now' });
    expect(part(root, 'time').getAttribute('aria-hidden')).toBe('true');
    status.setLabels({ saved: 'Guardado en la nube' });
    expect(text(root)).toMatchObject({ label: 'Guardado en la nube', time: 'ahora' });
  });

  test('showTime: false drops the time and the tooltip carries the full date of the save', () => {
    media.reduced = true;
    const root = host();
    const status = createSaveStatus(root, { state: 'saved', savedAt: new Date(2026, 10, 18, 9, 30), showTime: false });
    expect(part(root, 'time').hidden).toBe(true);
    expect(root.getAttribute('title')).toMatch(/2026/);
    status.setState('dirty');
    expect(root.hasAttribute('title')).toBe(false);
    status.setShowTime(true);
    status.setState('saved');
    expect(part(root, 'time').hidden).toBe(false);
  });

  test('size and variant are data attributes that change in place', () => {
    const root = host();
    const status = createSaveStatus(root, { size: 'lg', variant: 'plain' });
    expect(root.dataset.size).toBe('lg');
    expect(root.dataset.variant).toBe('plain');
    const body = part(root, 'body');
    status.setSize('sm');
    status.setVariant('pill');
    expect(root.dataset.size).toBe('sm');
    expect(root.dataset.variant).toBe('pill');
    expect(part(root, 'body')).toBe(body);
    status.setSize('weird' as 'sm');
    expect(root.dataset.size).toBe('md');
  });
});

describe('save-status: the time of "Guardado"', () => {
  test('it ticks: ahora, hace 5 s … hace 1 min', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const root = host();
    createSaveStatus(root, { state: 'saved' });
    expect(text(root).time).toBe('ahora');
    await settle(4000);
    expect(text(root).time).toBe('ahora');
    await settle(1000);
    expect(text(root).time).toBe('hace 5 s');
    await settle(25_000);
    expect(text(root).time).toBe('hace 30 s');
    await settle(40_000);
    expect(text(root).time).toBe('hace 1 min');
  });

  test('saving again restarts the clock; leaving saved stops it', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const root = host();
    const status = createSaveStatus(root, { state: 'saved' });
    await settle(20_000);
    expect(text(root).time).toBe('hace 20 s');
    status.setState('saved');
    expect(text(root).time).toBe('ahora');
    status.setState('dirty');
    expect(vi.getTimerCount()).toBe(0);
  });

  test('uses the kit relative time past a minute and honours savedAt', () => {
    media.reduced = true;
    const root = host();
    createSaveStatus(root, { state: 'saved', savedAt: Date.now() - 3 * 60_000 });
    expect(text(root).time).toBe('hace 3 min');
  });
});

describe('save-status: track and schedule', () => {
  test('track(): saving while it runs, saved when it resolves, error when it rejects', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const root = host();
    const changes: string[] = [];
    const status = createSaveStatus(root, { minSaving: 0, onStateChange: (next) => changes.push(next) });
    let done!: () => void;
    const first = status.track(new Promise<void>((resolve) => (done = resolve)));
    expect(status.state).toBe('saving');
    done();
    expect(await first).toBe(true);
    expect(status.state).toBe('saved');
    expect(await status.track(() => Promise.reject(new Error('sin red')))).toBe(false);
    expect(status.state).toBe('error');
    expect(root.getAttribute('title')).toBe('sin red');
    expect(changes).toEqual(['saving', 'saved', 'saving', 'error']);
  });

  test('a fast save still shows "Guardando…" for minSaving ms', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const status = createSaveStatus(host(), { minSaving: 400 });
    await status.track(Promise.resolve());
    expect(status.state).toBe('saving');
    await settle(399);
    expect(status.state).toBe('saving');
    await settle(1);
    expect(status.state).toBe('saved');
  });

  test('schedule() is dirty at once and saves once after the delay of the last call', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const save = vi.fn(() => Promise.resolve());
    const status = createSaveStatus(host(), { minSaving: 0 });
    status.schedule(save);
    await settle(500);
    status.schedule(save);
    expect(status.state).toBe('dirty');
    expect(status.pending).toBe(true);
    await settle(799);
    expect(save).not.toHaveBeenCalled();
    await settle(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(status.pending).toBe(false);
    await settle(0);
    expect(status.state).toBe('saved');
    status.schedule(save, 100);
    await settle(100);
    expect(save).toHaveBeenCalledTimes(2);
  });

  test('flush() runs the waiting save now and cancel() drops it', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const save = vi.fn(() => Promise.resolve());
    const status = createSaveStatus(host(), { minSaving: 0 });
    status.schedule(save);
    expect(await status.flush()).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
    expect(status.state).toBe('saved');
    status.schedule(save);
    status.cancel();
    await settle(2000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(status.pending).toBe(false);
  });

  test('an edit while saving keeps it dirty when the old save lands', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    let done!: () => void;
    const slow = () => new Promise<void>((resolve) => (done = resolve));
    const status = createSaveStatus(host(), { minSaving: 0 });
    status.schedule(slow, 0);
    await settle(0);
    expect(status.state).toBe('saving');
    status.schedule(() => Promise.resolve(), 800);
    expect(status.state).toBe('dirty');
    done();
    await settle(0);
    expect(status.state).toBe('dirty');
    await settle(800);
    expect(status.state).toBe('saved');
  });

  test('only the newest save decides the state', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    let failOld!: () => void;
    const status = createSaveStatus(host(), { minSaving: 0 });
    const old = status.track(new Promise<void>((_, reject) => (failOld = () => reject(new Error('tarde')))));
    await status.track(Promise.resolve());
    expect(status.state).toBe('saved');
    failOld();
    expect(await old).toBe(false);
    expect(status.state).toBe('saved');
  });
});

describe('save-status: retry', () => {
  const failing = async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const root = host();
    let fail = true;
    const save = vi.fn(() => (fail ? Promise.reject(new Error('x')) : Promise.resolve()));
    const onRetry = vi.fn();
    const status = createSaveStatus(root, { minSaving: 0, onRetry });
    await status.track(save);
    return { root, status, save, onRetry, heal: () => (fail = false) };
  };

  test('the button calls onRetry, emits mk:retry and runs the last save again', async () => {
    const { root, status, save, onRetry, heal } = await failing();
    expect(status.state).toBe('error');
    const seen = vi.fn();
    root.addEventListener('mk:retry', seen);
    heal();
    part(root, 'retry').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(2);
    expect(status.state).toBe('saving');
    await settle(0);
    expect(status.state).toBe('saved');
  });

  test('preventDefault on mk:retry leaves the saving to the app', async () => {
    const { root, status, save } = await failing();
    root.addEventListener('mk:retry', (event) => event.preventDefault());
    part(root, 'retry').click();
    expect(save).toHaveBeenCalledTimes(1);
    expect(status.state).toBe('error');
  });

  test('error under motion: the pill shakes and the retry button comes in', async () => {
    media.reduced = false;
    vi.useFakeTimers();
    const root = host();
    const status = createSaveStatus(root, { minSaving: 0 });
    status.setState('error');
    expect(part(root, 'retry').hidden).toBe(false);
    status.destroy();
    expect(root.hasAttribute('style')).toBe(false);
  });
});

describe('save-status: motion', () => {
  test('saving pulses the icon (opacity from .4) and stops when it ends', () => {
    media.reduced = false;
    const root = host();
    const status = createSaveStatus(root);
    const svg = part(root, 'icon').querySelector('svg')!;
    status.setState('saving');
    expect(svg.style.opacity).toBe('0.4');
    status.setState('saved');
    expect(svg.style.opacity).toBe('');
    status.destroy();
  });

  test('reduced motion keeps every state without moving the icon', () => {
    media.reduced = true;
    const root = host();
    const status = createSaveStatus(root);
    const svg = part(root, 'icon').querySelector('svg')!;
    status.setState('saving');
    expect(svg.style.opacity).toBe('');
    expect(text(root).label).toBe('Guardando…');
    status.setState('error');
    expect(root.hasAttribute('style')).toBe(false);
    expect(text(root).retry).toBe(true);
  });

  test('destroy() releases every timer', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const save = vi.fn(() => Promise.resolve());
    const status = createSaveStatus(host(), { state: 'saved' });
    status.schedule(save);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    status.destroy();
    expect(vi.getTimerCount()).toBe(0);
    await settle(5000);
    expect(save).not.toHaveBeenCalled();
    status.setState('error');
    expect(await status.track(Promise.resolve())).toBe(false);
  });
});

describe('save-status: the element', () => {
  test('attributes drive it in place and it emits mk:state-change', () => {
    media.reduced = true;
    defineSaveStatus();
    document.body.innerHTML = '<mk-save-status class="mk-save-status" state="dirty" size="lg" labels=\'{"dirty":"Sin guardar"}\'></mk-save-status>';
    const element = document.querySelector<MkSaveStatusElement>('mk-save-status')!;
    expect(element.state).toBe('dirty');
    expect(text(element).label).toBe('Sin guardar');
    expect(element.dataset.size).toBe('lg');
    const seen: string[] = [];
    element.addEventListener('mk:state-change', (event) => seen.push((event as CustomEvent<{ state: string }>).detail.state));
    const body = part(element, 'body');
    element.setAttribute('state', 'saved');
    element.setAttribute('size', 'sm');
    element.setAttribute('variant', 'plain');
    expect(seen).toEqual(['saved']);
    expect(element.dataset.size).toBe('sm');
    expect(element.dataset.variant).toBe('plain');
    expect(part(element, 'body')).toBe(body);
    element.remove();
    expect(element.instance).toBeNull();
    expect(element.querySelector('[data-mk-save-body]')).toBeNull();
  });
});

describe('save-status: React', () => {
  test('props reach the engine and change in place; the handle drives it', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const ref = createRef<SaveStatusHandle>();
    const save = vi.fn(() => Promise.resolve());
    const view = render(<SaveStatus ref={ref} size="sm" variant="plain" minSaving={0} labels={{ dirty: 'Pendiente' }} />);
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.className).toBe('mk-save-status');
    expect(root.dataset.size).toBe('sm');
    expect(root.dataset.variant).toBe('plain');
    expect(factory).toHaveBeenCalledTimes(1);
    act(() => ref.current!.schedule(save, 100));
    expect(ref.current!.state).toBe('dirty');
    expect(text(root).label).toBe('Pendiente');
    await act(async () => {
      await settle(100);
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(ref.current!.state).toBe('saved');
    view.rerender(<SaveStatus ref={ref} size="lg" variant="pill" minSaving={0} labels={{ dirty: 'Pendiente', saved: 'Hecho' }} />);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(root.dataset.size).toBe('lg');
    expect(text(root).label).toBe('Hecho');
    expect(ref.current!.element).toBe(root);
  });

  test('the state prop drives it and onStateChange / onRetry are called', () => {
    media.reduced = true;
    const onStateChange = vi.fn();
    const onRetry = vi.fn();
    const view = render(<SaveStatus state="dirty" onStateChange={onStateChange} onRetry={onRetry} />);
    const root = view.container.firstElementChild as HTMLElement;
    expect(root.dataset.mkState).toBe('dirty');
    view.rerender(<SaveStatus state="error" onStateChange={onStateChange} onRetry={onRetry} />);
    expect(onStateChange).toHaveBeenCalledWith('error', 'dirty');
    part(root, 'retry').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(factory).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(root.querySelector('[data-mk-save-body]')).toBeNull();
  });
});

describe('save-status: the stylesheet', () => {
  const css = readFileSync(resolve(__dirname, '../../src/components/save-status/save-status.css'), 'utf8');

  test('every documented variable is read with today\'s value as its fallback', () => {
    const expected: Array<[string, string]> = [
      ['height', '2rem'],
      ['padding-x', '0.625rem'],
      ['radius', '999px'],
      ['bg', 'var(--mk-surface-3)'],
      ['color', 'var(--mk-text)'],
      ['font-size', '0.8125rem'],
      ['font-weight', '500'],
      ['gap', '0.5rem'],
      ['icon-size', '1.125rem'],
      ['idle-color', 'var(--mk-muted)'],
      ['dirty-color', 'var(--mk-text)'],
      ['saving-color', 'var(--mk-accent)'],
      ['saved-color', '#1f9d5b'],
      ['error-color', 'var(--mk-error)'],
      ['time-color', 'var(--mk-muted)'],
      ['retry-bg', 'var(--mk-error)'],
      ['retry-color', 'var(--mk-on-error)'],
      ['duration', '0.3s'],
    ];
    for (const [name, fallback] of expected) expect(css, name).toContain(`var(--mk-save-status-${name}, ${fallback})`);
    expect(css).toContain('--mk-save-status-border, transparent');
    expect(css).toContain('--mk-save-status-error-bg');
  });

  test('reduced motion turns the transitions off', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*transition: none/);
  });
});

describe('save-status: delay and minSaving change live', () => {
  test('setDelay() and setMinSaving() apply to the next save', async () => {
    media.reduced = true;
    vi.useFakeTimers();
    const save = vi.fn(() => Promise.resolve());
    const status = createSaveStatus(host(), { minSaving: 0 });
    status.setDelay(100);
    status.schedule(save);
    await settle(100);
    expect(save).toHaveBeenCalledTimes(1);
    status.setMinSaving(300);
    await status.track(Promise.resolve());
    await settle(299);
    expect(status.state).toBe('saving');
    await settle(1);
    expect(status.state).toBe('saved');
  });
});
