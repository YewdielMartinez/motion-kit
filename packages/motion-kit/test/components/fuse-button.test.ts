import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createFuseButton, type FuseButtonOptions, type FuseButtonState } from '../../src/components/fuse-button/engine';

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

describe('fuse-button: bloom', () => {
  const PEOPLE = [
    { id: 'a', label: 'Ana', sublabel: 'remitente', initials: 'AN', removable: true },
    { id: 'b', label: 'Beto', sublabel: 'cc', removable: true },
    { id: 'c', label: 'Equipo', sublabel: 'lista, 12 personas', tone: 'warn' as const, count: 12, removable: true },
  ];
  const LABELS = { primary: 'Responder', sublabel: '{count} personas', header: 'Llega a {count} personas' };
  const bloom = (options: FuseButtonOptions = {}, html?: string) => {
    media.reduced = true;
    const root = setup(html);
    const fuse = createFuseButton(root, { mode: 'bloom', side: 'bottom', resetAfter: 0, items: PEOPLE, labels: LABELS, ...options });
    return { root, fuse };
  };
  const main = (root: HTMLElement) => root.querySelector('[data-mk-fuse-part="main"]') as HTMLButtonElement;
  const panelOf = (root: HTMLElement) => root.querySelector('[data-mk-fuse-panel]') as HTMLElement;
  const text = (root: HTMLElement) => root.querySelector('[data-mk-fuse-part="main"] [data-mk-fuse-text]')?.textContent;
  const sub = (root: HTMLElement) => root.querySelector('[data-mk-fuse-part="main"] [data-mk-fuse-sub]')?.textContent;
  const header = (root: HTMLElement) => root.querySelector('[data-mk-fuse-header]') as HTMLElement;
  const bodies = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-mk-fuse-item] [data-mk-fuse-body]')];
  const removeButton = (root: HTMLElement, id: string) => root.querySelector(`[data-mk-id="${id}"] [data-mk-fuse-remove]`) as HTMLButtonElement;
  const pointer = (el: Element, type: string, x = 0, y = 0) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, button: 0 }));

  for (const reduced of [false, true]) {
    test(`destroy() while open leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = setup();
      const before = root.outerHTML;
      const fuse = createFuseButton(root, { mode: 'bloom', items: PEOPLE, secondary: [{ id: 'r', label: 'Responder' }] });
      main(root).click();
      expect(fuse.state).toBe('open');
      if (!reduced) expect((root.querySelector('[data-mk-fuse-layer]') as HTMLElement).style.filter).toMatch(/url\("?#mk-goo/);
      fuse.destroy();
      expect(root.outerHTML).toBe(before);
      expect(document.querySelector('[data-mk-goo]')).toBeNull();
    });
  }

  test('the goo draws the shapes sharp over the liquid, so the white pill does not smear into the panel', () => {
    const root = setup();
    createFuseButton(root, { mode: 'bloom', items: PEOPLE });
    const nodes = [...root.querySelectorAll('[data-mk-goo] filter feMergeNode')].map((node) => node.getAttribute('in'));
    expect(nodes).toEqual(['goo', 'SourceGraphic']);
    // The other modes keep the plain goo: same-colour blobs melt as before.
    const plain = setup();
    createFuseButton(plain, { mode: 'fuse' });
    expect(plain.querySelector('[data-mk-goo] feMerge')).toBeNull();
  });

  test('starts idle with one pill that names and controls its panel', () => {
    const { root, fuse } = bloom();
    expect(fuse.state).toBe('idle');
    expect(root.getAttribute('data-mk-mode')).toBe('bloom');
    expect(main(root).getAttribute('aria-expanded')).toBe('false');
    expect(main(root).getAttribute('aria-controls')).toBe(panelOf(root).id);
    expect(panelOf(root).hasAttribute('inert')).toBe(true);
    expect(text(root)).toBe('Responder');
    expect(sub(root)).toBe('14 personas');
    expect(fuse.items.map((item) => item.id)).toEqual(['a', 'b', 'c']);
    expect(root.querySelectorAll('[data-mk-fuse-part]')).toHaveLength(2);
  });

  test('the first click opens and announces, the second confirms through loading to success', async () => {
    const onConfirm = vi.fn();
    const states: FuseButtonState[] = [];
    const { root, fuse } = bloom({ onConfirm, onStateChange: (s) => states.push(s) });
    main(root).click();
    expect(fuse.state).toBe('open');
    expect(main(root).getAttribute('aria-expanded')).toBe('true');
    expect(panelOf(root).hasAttribute('inert')).toBe(false);
    expect(header(root).textContent).toBe('Llega a 14 personas');
    await until(() => expect(status(root).textContent).toContain('Llega a 14 personas'));
    main(root).click();
    expect(fuse.state).toBe('loading');
    expect(main(root).getAttribute('aria-busy')).toBe('true');
    expect(typeof onConfirm.mock.calls[0]?.[0]?.progress).toBe('function');
    await until(() => expect(fuse.state).toBe('success'));
    expect(states).toEqual(['idle', 'open', 'loading', 'success']);
  });

  test('progress fills the pill and writes the percent', async () => {
    let resolve!: () => void;
    const { root, fuse } = bloom({
      labels: { ...LABELS, loading: 'Subiendo {percent} %' },
      onConfirm: (detail) => {
        detail.progress(0.5);
        return new Promise<void>((r) => (resolve = r));
      },
    });
    fuse.open();
    const result = fuse.confirm();
    expect(text(root)).toBe('Subiendo 50 %');
    expect(root.hasAttribute('data-mk-progress')).toBe(true);
    expect((root.querySelector('[data-mk-fuse-fill]') as HTMLElement).style.scale).toBe('0.5000 1');
    resolve();
    expect(await result).toBe(true);
    expect(root.hasAttribute('data-mk-progress')).toBe(false);
  });

  test('Escape and an outside press close it, call onCancel and give the focus back to the button', () => {
    const onCancel = vi.fn();
    const { root, fuse } = bloom({ onCancel });
    main(root).click();
    key(main(root), 'ArrowDown');
    expect(document.activeElement).toBe(bodies(root)[0]);
    key(bodies(root)[0]!, 'Escape');
    expect(fuse.state).toBe('idle');
    expect(document.activeElement).toBe(main(root));
    expect(main(root).getAttribute('aria-expanded')).toBe('false');
    fuse.open();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(fuse.state).toBe('idle');
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  test('arrows move through the items with a roving tab stop, and past the edge back to the button', () => {
    const { root } = bloom();
    main(root).click();
    key(main(root), 'ArrowDown');
    const [first, second, third] = bodies(root);
    expect(document.activeElement).toBe(first);
    key(first!, 'ArrowDown');
    expect(document.activeElement).toBe(second);
    expect(second!.tabIndex).toBe(0);
    expect(first!.tabIndex).toBe(-1);
    key(second!, 'End');
    expect(document.activeElement).toBe(third);
    key(third!, 'Home');
    key(first!, 'ArrowUp');
    expect(document.activeElement).toBe(main(root));
  });

  test('removing an item folds it, recounts, rolls the labels, announces and fires onRemove', async () => {
    const onRemove = vi.fn();
    const events: number[] = [];
    const { root, fuse } = bloom({ onRemove });
    root.addEventListener('mk:remove', (e) => events.push((e as CustomEvent).detail.count));
    main(root).click();
    expect(header(root).hasAttribute('data-mk-warn')).toBe(true);
    expect(root.querySelector('[data-mk-id="c"]')?.getAttribute('data-mk-tone')).toBe('warn');
    removeButton(root, 'c').click();
    expect(fuse.items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(root.querySelector('[data-mk-id="c"]')).toBeNull();
    expect(sub(root)).toBe('2 personas');
    expect(header(root).textContent).toBe('Llega a 2 personas');
    expect(header(root).hasAttribute('data-mk-warn')).toBe(false);
    expect(onRemove).toHaveBeenCalledWith(PEOPLE[2], [PEOPLE[0], PEOPLE[1]]);
    expect(events).toEqual([2]);
    await until(() => expect(status(root).textContent).toBe('Equipo quitado. Quedan 2.'));
    // The keyboard removes too, and the focus moves to a neighbour.
    key(main(root), 'ArrowDown');
    key(bodies(root)[0]!, 'Delete');
    expect(fuse.items.map((item) => item.id)).toEqual(['b']);
    expect(document.activeElement).toBe(bodies(root)[0]);
  });

  test('with every item gone the panel says so and the pill cannot confirm', async () => {
    const onConfirm = vi.fn();
    const { root, fuse } = bloom({ onConfirm, labels: { ...LABELS, empty: 'Sin destinatarios' } });
    fuse.open();
    for (const id of ['a', 'b', 'c']) fuse.remove(id);
    expect((root.querySelector('[data-mk-fuse-empty]') as HTMLElement).hidden).toBe(false);
    expect(main(root).getAttribute('aria-disabled')).toBe('true');
    expect(await fuse.confirm()).toBe(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('setItems keeps the state and recounts', () => {
    const { root, fuse } = bloom();
    fuse.open();
    fuse.setItems([...PEOPLE, { id: 'd', label: 'Dora', removable: false }]);
    expect(fuse.state).toBe('open');
    expect(bodies(root)).toHaveLength(4);
    expect(sub(root)).toBe('15 personas');
    expect(root.querySelector('[data-mk-id="d"] [data-mk-fuse-remove]')).toBeNull();
  });

  test('selectable items fire onSelect, are pressed and close the panel', async () => {
    const onSelect = vi.fn();
    const { root, fuse } = bloom({ selectable: true, onSelect });
    main(root).click();
    const second = bodies(root)[1]!;
    expect(second.tagName).toBe('BUTTON');
    second.click();
    expect(onSelect).toHaveBeenCalledWith(PEOPLE[1]);
    expect(second.getAttribute('aria-pressed')).toBe('true');
    await until(() => expect(fuse.state).toBe('idle'));
    expect(document.activeElement).toBe(main(root));
  });

  test('secondary buttons fire onSecondary and mk:secondary; the close button cancels', () => {
    const onSecondary = vi.fn();
    const ids: string[] = [];
    const { root, fuse } = bloom({ secondary: [{ id: 'reply', label: 'Responder' }], onSecondary });
    root.addEventListener('mk:secondary', (e) => ids.push((e as CustomEvent).detail.id));
    (root.querySelector('[data-mk-fuse-part="s0"]') as HTMLButtonElement).click();
    expect(onSecondary).toHaveBeenCalledWith('reply');
    expect(ids).toEqual(['reply']);
    const close = root.querySelector('[data-mk-fuse-part="close"]') as HTMLButtonElement;
    expect(close.tabIndex).toBe(-1);
    fuse.open();
    expect(close.tabIndex).toBe(0);
    expect(close.getAttribute('aria-label')).toBe('Cerrar');
    close.click();
    expect(fuse.state).toBe('idle');
  });

  test('hold: pressing previews, releasing on the button confirms, sliding away and releasing cancels', async () => {
    const onCancel = vi.fn();
    const { root, fuse } = bloom({ trigger: 'hold', onCancel });
    pointer(main(root), 'pointerdown');
    expect(fuse.state).toBe('open');
    await new Promise((r) => setTimeout(r, 280));
    pointer(main(root), 'pointerup');
    expect(fuse.state).toBe('loading');
    // The click that ends the press is not a second activation.
    main(root).click();
    await until(() => expect(fuse.state).toBe('success'));

    const other = bloom({ trigger: 'hold', onCancel });
    pointer(main(other.root), 'pointerdown');
    pointer(main(other.root), 'pointermove', 400, 400);
    expect(other.root.hasAttribute('data-mk-armed')).toBe(true);
    expect(text(other.root)).toBe('Suelta para cancelar');
    pointer(main(other.root), 'pointerup', 400, 400);
    expect(other.fuse.state).toBe('idle');
    expect(onCancel).toHaveBeenCalledTimes(1);

    // A quick tap stays open, like a click.
    pointer(main(other.root), 'pointerdown');
    pointer(main(other.root), 'pointerup');
    expect(other.fuse.state).toBe('open');
  });

  test('an error comes back open to try again', async () => {
    const { fuse } = bloom({ onConfirm: () => Promise.reject(new Error('x')) });
    fuse.open();
    expect(await fuse.confirm()).toBe(false);
    expect(fuse.state).toBe('error');
    await until(() => expect(fuse.state).toBe('open'));
  });

  test('stack lays the photos out as tiles with their pictures', () => {
    const { root } = bloom({ layout: 'stack', items: [{ id: 'p', label: 'sierra.jpg', image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', removable: true }] });
    expect(root.getAttribute('data-mk-layout')).toBe('stack');
    expect(root.querySelector('[data-mk-id="p"] img')?.getAttribute('src')).toContain('data:image/gif');
    expect(removeButton(root, 'p').getAttribute('aria-label')).toBe('Quitar sierra.jpg');
  });

  test('React renders it on the server without items', async () => {
    const { createElement } = await import('react');
    const { renderToString } = await import('react-dom/server');
    const { FuseButton } = await import('../../src/components/fuse-button/react');
    expect(() => renderToString(createElement(FuseButton, { mode: 'bloom' }))).not.toThrow();
  });
});
