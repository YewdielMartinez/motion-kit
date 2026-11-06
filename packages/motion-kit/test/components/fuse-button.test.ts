import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createFuseButton, type FuseButtonState } from '../../src/components/fuse-button/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (html = '<div class="mk-fuse-button"></div>') => mount(html).firstElementChild as HTMLElement;
const partA = (root: HTMLElement) => root.querySelector('[data-mk-fuse-part="a"]') as HTMLButtonElement;
const partB = (root: HTMLElement) => root.querySelector('[data-mk-fuse-part="b"]') as HTMLButtonElement;
const state = (root: HTMLElement) => root.getAttribute('data-mk-state');
const label = (button: HTMLElement) => button.textContent?.trim();
const status = (root: HTMLElement) => root.querySelector('[data-mk-fuse-status]') as HTMLElement;
const key = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const until = (check: () => void) => vi.waitFor(check, { timeout: 2000, interval: 10 });

describe('fuse-button', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-fuse-button"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createFuseButton(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('destroy() puts authored fallback buttons back', () => {
    const root = setup('<div class="mk-fuse-button"><button>Nada</button><button>Vale</button></div>');
    const before = root.outerHTML;
    const instance = createFuseButton(root, { gap: 12, primaryColor: '#f00' });
    expect(label(partA(root))).toBe('Nada');
    expect(label(partB(root))).toBe('Vale');
    instance.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('fuse mode starts idle with Cancelar and Confirmar, a status region and mode attributes', () => {
    const root = setup();
    const fuse = createFuseButton(root);
    expect(fuse.state).toBe('idle');
    expect(state(root)).toBe('idle');
    expect(root.getAttribute('data-mk-mode')).toBe('fuse');
    expect(root.getAttribute('data-mk-tone')).toBe('neutral');
    expect(label(partA(root))).toBe('Cancelar');
    expect(label(partB(root))).toBe('Confirmar');
    expect(partA(root).hidden).toBe(false);
    expect(partB(root).hidden).toBe(false);
    expect(partA(root).type).toBe('button');
    expect(status(root).getAttribute('role')).toBe('status');
    expect(status(root).getAttribute('aria-live')).toBe('polite');
  });

  test('custom labels, size options and colours are applied', () => {
    const root = setup();
    createFuseButton(root, { labels: { primary: 'Guardar', secondary: 'Volver' }, gap: 12, height: 52, successColor: '#0a0' });
    expect(label(partA(root))).toBe('Volver');
    expect(label(partB(root))).toBe('Guardar');
    expect(root.style.getPropertyValue('--mk-fuse-gap')).toBe('12px');
    expect(root.style.getPropertyValue('--mk-fuse-height')).toBe('52px');
    expect(root.style.getPropertyValue('--mk-fuse-success')).toBe('#0a0');
  });

  test('a named root becomes a group', () => {
    const root = setup('<div class="mk-fuse-button" aria-label="Guardar cambios"></div>');
    createFuseButton(root);
    expect(root.getAttribute('role')).toBe('group');
  });

  test('confirm() runs idle, loading, success and resolves true', async () => {
    media.reduced = true;
    const root = setup();
    const states: FuseButtonState[] = [];
    const events: string[] = [];
    root.addEventListener('mk:state', (e) => events.push((e as CustomEvent).detail.state));
    const onConfirm = vi.fn();
    const fuse = createFuseButton(root, { resetAfter: 0, onConfirm, onStateChange: (s) => states.push(s) });
    const result = fuse.confirm();
    expect(fuse.state).toBe('loading');
    expect(partB(root).getAttribute('aria-busy')).toBe('true');
    expect(partB(root).getAttribute('aria-disabled')).toBe('true');
    expect(label(partB(root))).toBe('Procesando');
    expect(await result).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(fuse.state).toBe('success');
    expect(label(partB(root))).toBe('Hecho');
    expect(partA(root).getAttribute('aria-hidden')).toBe('true');
    expect(partA(root).tabIndex).toBe(-1);
    expect(partB(root).getAttribute('aria-busy')).toBeNull();
    expect(states).toEqual(['idle', 'loading', 'success']);
    expect(events).toEqual(['idle', 'loading', 'success']);
  });

  test('the status region announces each state', async () => {
    media.reduced = true;
    const root = setup();
    const fuse = createFuseButton(root, { resetAfter: 0 });
    await fuse.confirm();
    await until(() => expect(status(root).textContent).toBe('Hecho'));
  });

  test('a pending promise keeps the spinner until it settles', async () => {
    media.reduced = true;
    const root = setup();
    let resolve!: () => void;
    const fuse = createFuseButton(root, { resetAfter: 0, onConfirm: () => new Promise<void>((r) => (resolve = r)) });
    const result = fuse.confirm();
    await new Promise((r) => setTimeout(r, 40));
    expect(fuse.state).toBe('loading');
    resolve();
    expect(await result).toBe(true);
    expect(fuse.state).toBe('success');
  });

  test('a rejected promise shows the error and resolves false', async () => {
    media.reduced = true;
    const root = setup();
    const fuse = createFuseButton(root, { onConfirm: () => Promise.reject(new Error('no')) });
    expect(await fuse.confirm()).toBe(false);
    expect(fuse.state).toBe('error');
    expect(label(partB(root))).toBe('No se pudo');
  });

  test('onConfirm returning false or a throw is an error', async () => {
    media.reduced = true;
    const falsy = setup();
    const a = createFuseButton(falsy, { onConfirm: () => false });
    expect(await a.confirm()).toBe(false);
    expect(a.state).toBe('error');
    const throwing = setup();
    const b = createFuseButton(throwing, {
      onConfirm: () => {
        throw new Error('boom');
      },
    });
    expect(await b.confirm()).toBe(false);
    expect(b.state).toBe('error');
  });

  test('mk:confirm is cancelable and supports waitUntil', async () => {
    media.reduced = true;
    const blocked = setup();
    blocked.addEventListener('mk:confirm', (e) => e.preventDefault());
    const onConfirm = vi.fn();
    const first = createFuseButton(blocked, { onConfirm });
    expect(await first.confirm()).toBe(false);
    expect(first.state).toBe('idle');
    expect(onConfirm).not.toHaveBeenCalled();

    const waiting = setup();
    waiting.addEventListener('mk:confirm', (e) => (e as CustomEvent).detail.waitUntil(Promise.resolve(false)));
    const second = createFuseButton(waiting, { resetAfter: 0 });
    expect(await second.confirm()).toBe(false);
    expect(second.state).toBe('error');
  });

  test('clicking Confirmar confirms and moves focus to the resulting button', async () => {
    media.reduced = true;
    const root = setup();
    const fuse = createFuseButton(root, { resetAfter: 0 });
    partB(root).click();
    expect(fuse.state).toBe('loading');
    expect(document.activeElement).toBe(partB(root));
    await until(() => expect(fuse.state).toBe('success'));
  });

  test('clicking Cancelar in fuse mode calls onCancel and emits mk:cancel without changing state', () => {
    media.reduced = true;
    const root = setup();
    const onCancel = vi.fn();
    const cancels: number[] = [];
    root.addEventListener('mk:cancel', () => cancels.push(1));
    const fuse = createFuseButton(root, { onCancel });
    partA(root).click();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(cancels).toHaveLength(1);
    expect(fuse.state).toBe('idle');
  });

  test('success resets to idle after resetAfter and cancel()/reset() split it again', async () => {
    media.reduced = true;
    const root = setup();
    const fuse = createFuseButton(root, { resetAfter: 60 });
    await fuse.confirm();
    expect(fuse.state).toBe('success');
    await until(() => expect(fuse.state).toBe('idle'));
    expect(label(partA(root))).toBe('Cancelar');

    const other = setup();
    const manual = createFuseButton(other, { resetAfter: 0 });
    await manual.confirm();
    manual.reset();
    expect(manual.state).toBe('idle');
    await manual.confirm();
    manual.cancel();
    expect(manual.state).toBe('idle');
  });

  test('confirm() is ignored while loading or after success', async () => {
    media.reduced = true;
    const root = setup();
    const onConfirm = vi.fn();
    const fuse = createFuseButton(root, { resetAfter: 0, onConfirm });
    const first = fuse.confirm();
    expect(await fuse.confirm()).toBe(false);
    await first;
    expect(await fuse.confirm()).toBe(false);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('arrow keys move focus between the two choices', () => {
    media.reduced = true;
    const root = setup();
    createFuseButton(root);
    partA(root).focus();
    key(partA(root), 'ArrowRight');
    expect(document.activeElement).toBe(partB(root));
    key(partB(root), 'ArrowLeft');
    expect(document.activeElement).toBe(partA(root));
  });

  test('disabled disables both buttons, blocks confirm(), and setDisabled toggles it', async () => {
    media.reduced = true;
    const root = setup();
    const onConfirm = vi.fn();
    const fuse = createFuseButton(root, { disabled: true, onConfirm });
    expect(partA(root).disabled).toBe(true);
    expect(partB(root).disabled).toBe(true);
    expect(root.hasAttribute('data-mk-disabled')).toBe(true);
    expect(await fuse.confirm()).toBe(false);
    expect(onConfirm).not.toHaveBeenCalled();
    fuse.setDisabled(false);
    expect(partB(root).disabled).toBe(false);
    expect(root.hasAttribute('data-mk-disabled')).toBe(false);
    expect(await fuse.confirm()).toBe(true);
  });

  describe('split mode', () => {
    const split = (options = {}) => {
      media.reduced = true;
      const root = setup();
      const fuse = createFuseButton(root, { mode: 'split', resetAfter: 0, ...options });
      return { root, fuse };
    };

    test('starts as a single Eliminar button with danger tone', () => {
      const { root, fuse } = split();
      expect(fuse.state).toBe('idle');
      expect(root.getAttribute('data-mk-mode')).toBe('split');
      expect(root.getAttribute('data-mk-tone')).toBe('danger');
      expect(label(partA(root))).toBe('Eliminar');
      expect(partA(root).hidden).toBe(false);
      expect(partB(root).hidden).toBe(true);
      expect(partB(root).tabIndex).toBe(-1);
    });

    test('open() divides into Cancelar and Sí, eliminar and announces the prompt', async () => {
      const { root, fuse } = split();
      fuse.open();
      expect(fuse.state).toBe('open');
      expect(label(partA(root))).toBe('Cancelar');
      expect(label(partB(root))).toBe('Sí, eliminar');
      expect(partB(root).hidden).toBe(false);
      await until(() => expect(status(root).textContent).toBe('¿Eliminar? Cancelar o Sí, eliminar'));
    });

    test('clicking the trigger opens and focuses Cancelar', () => {
      const { root, fuse } = split();
      partA(root).click();
      expect(fuse.state).toBe('open');
      expect(document.activeElement).toBe(partA(root));
    });

    test('Cancelar closes, calls onCancel and emits mk:cancel; focus lands on the trigger', () => {
      const onCancel = vi.fn();
      const { root, fuse } = split({ onCancel });
      const cancels: number[] = [];
      root.addEventListener('mk:cancel', () => cancels.push(1));
      partA(root).click();
      partA(root).click();
      expect(fuse.state).toBe('idle');
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(cancels).toHaveLength(1);
      expect(label(partA(root))).toBe('Eliminar');
      expect(document.activeElement).toBe(partA(root));
    });

    test('Escape closes it only when open', () => {
      const { root, fuse } = split();
      const idle = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      root.dispatchEvent(idle);
      expect(idle.defaultPrevented).toBe(false);
      fuse.open();
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      partA(root).dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(fuse.state).toBe('idle');
    });

    test('a pointerdown outside closes it; inside does not', () => {
      const { root, fuse } = split();
      fuse.open();
      partA(root).dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(fuse.state).toBe('open');
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(fuse.state).toBe('idle');
    });

    test('confirming from open runs the flow with the split labels', async () => {
      const onConfirm = vi.fn();
      const { root, fuse } = split({ onConfirm });
      fuse.open();
      partB(root).click();
      expect(fuse.state).toBe('loading');
      expect(label(partB(root))).toBe('Eliminando');
      await until(() => expect(fuse.state).toBe('success'));
      expect(label(partB(root))).toBe('Eliminado');
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    test('open() does nothing in fuse mode or when disabled', () => {
      const { fuse } = split({ disabled: true });
      fuse.open();
      expect(fuse.state).toBe('idle');
      const root = setup();
      const plain = createFuseButton(root);
      plain.open();
      expect(plain.state).toBe('idle');
    });

    test('an error returns to the open state to try again', async () => {
      const { fuse } = split({ onConfirm: () => Promise.reject(new Error('x')) });
      fuse.open();
      expect(await fuse.confirm()).toBe(false);
      expect(fuse.state).toBe('error');
      fuse.reset();
      expect(fuse.state).toBe('idle');
    });
  });

  test('destroy() while loading stops further state changes', async () => {
    media.reduced = true;
    const root = setup();
    let resolve!: () => void;
    const onStateChange = vi.fn();
    const fuse = createFuseButton(root, { onStateChange, onConfirm: () => new Promise<void>((r) => (resolve = r)) });
    void fuse.confirm();
    const calls = onStateChange.mock.calls.length;
    fuse.destroy();
    resolve();
    await new Promise((r) => setTimeout(r, 60));
    expect(onStateChange.mock.calls.length).toBe(calls);
    expect(root.querySelector('[data-mk-fuse-part]')).toBeNull();
  });

  test('a null root returns an inert instance', async () => {
    const fuse = createFuseButton(null);
    expect(fuse.state).toBe('idle');
    expect(await fuse.confirm()).toBe(false);
    expect(() => {
      fuse.open();
      fuse.cancel();
      fuse.reset();
      fuse.setDisabled(true);
      fuse.destroy();
    }).not.toThrow();
  });
});

describe('fuse-button: a pending confirm', () => {
  const pendingRoot = () => mount('<div class="mk-fuse-button"></div>').firstElementChild as HTMLElement;

  test('reset() ends it instead of leaving the promise hanging', async () => {
    const instance = createFuseButton(pendingRoot(), { mode: 'fuse', onConfirm: () => Promise.resolve(true) });
    const result = instance.confirm();
    await Promise.resolve();
    await Promise.resolve();
    instance.reset();
    await expect(result).resolves.toBe(false);
    instance.destroy();
  });

  test('destroy() ends it too', async () => {
    const instance = createFuseButton(pendingRoot(), { mode: 'fuse', onConfirm: () => Promise.resolve(true) });
    const result = instance.confirm();
    await Promise.resolve();
    await Promise.resolve();
    instance.destroy();
    await expect(result).resolves.toBe(false);
  });
});
