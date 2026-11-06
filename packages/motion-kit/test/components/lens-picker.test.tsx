import { afterEach, describe, expect, test, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { gsap } from '../../src/core/gsap';
import { mount } from '../helpers';
import { media } from '../setup';
import { createLensPicker, focusAt, type LensPickerOptions } from '../../src/components/lens-picker/engine';
import { LensPicker } from '../../src/components/lens-picker/react';
import { defineLensPicker, type MkLensPickerElement } from '../../src/components/lens-picker/element';

afterEach(() => {
  cleanup();
  gsap.globalTimeline.getChildren(true, true, true).forEach((animation) => animation.kill());
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

const items = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota'].map((label) => ({ value: label.toLowerCase(), label, meta: '2024' }));
const shots = items.slice(0, 4).map((item) => ({ ...item, image: `data:image/gif;base64,${item.value}`, alt: `Foto ${item.label}` }));

const setup = (options: LensPickerOptions = {}, html = '<div class="mk-lens-picker"></div>') => {
  const root = mount(html).firstElementChild as HTMLElement;
  return { root, instance: createLensPicker(root, { options: items, value: 'epsilon', name: 'choice', label: 'Elige', ...options }) };
};
const option = (root: HTMLElement, value: number) => root.querySelector<HTMLElement>(`[data-mk-lens-option="${value}"]`)!;
const list = (root: HTMLElement) => root.querySelector<HTMLElement>('[role="listbox"]')!;
const field = (root: HTMLElement) => root.querySelector<HTMLInputElement>('input[type="hidden"]')!;
const turn = (node: HTMLElement) => Number(/,\s*(-?[\d.]+)rad\)/.exec(node.style.transform)?.[1]);
const shown = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-mk-lens-layer]')].filter((layer) => layer.style.visibility === 'visible');
const pointer = (type: string, target: EventTarget, init: Record<string, number>) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  target.dispatchEvent(event);
  return event;
};
const finish = () => gsap.globalTimeline.getChildren(true, true, true).forEach((animation) => animation.progress(1));

describe('lens-picker', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-lens-picker" style="color: red"><div data-mk-lens-preview style="margin: 1px"><img data-value="a" alt="" style="opacity: .5"></div></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createLensPicker(root, { options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', image: 'b.png' }], value: 'a', color: 'blue' });
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      expect(root.style.getPropertyValue('--mk-lens-color')).toBe('blue');
      fireEvent.keyDown(list(root), { key: 'ArrowDown' });
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('without a root it stays inert', () => {
    const instance = createLensPicker(null);
    expect(instance.value).toBe('');
    expect(() => instance.setValue('a')).not.toThrow();
    instance.destroy();
  });

  test('the chosen option is square to the camera and the others turn on a real 3D ring', () => {
    media.reduced = true;
    const { root } = setup();
    expect(turn(option(root, 4))).toBe(0);
    expect(option(root, 4).style.transform).toContain('scale(1.0000)');
    // One rigid rotation about the tilted axis, with depth: not a flat list rotated in its plane.
    expect(option(root, 3).style.transform).toMatch(/translate3d\(-[\d.]+px, 0(px)?, -[\d.]+px\) rotate3d\(-0\.69466, 0, 0\.71934, -0\.29671rad\)/);
    expect(turn(option(root, 5))).toBeCloseTo(0.29671, 4);
    expect(list(root).style.perspective).toMatch(/px$/);
    // Depth of field falls with distance, both ways.
    const opacity = (index: number) => Number(option(root, index).style.opacity);
    expect(opacity(4)).toBe(1);
    expect(opacity(5)).toBeLessThan(1);
    expect(opacity(6)).toBeLessThan(opacity(5));
    expect(opacity(3)).toBeCloseTo(opacity(5), 5);
    expect(opacity(0)).toBe(0);
    expect(option(root, 0).style.pointerEvents).toBe('none');
  });

  test('focus falls off continuously with distance', () => {
    const near = focusAt(0.5, 3.85), far = focusAt(2.5, 3.85);
    expect(focusAt(0, 3.85)).toEqual({ opacity: 1, blur: 0, scale: 1 });
    expect(near.opacity).toBeGreaterThan(far.opacity);
    expect(near.blur).toBeLessThan(far.blur);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(focusAt(0.5, 3.85, 0).blur).toBe(0);
    expect(focusAt(3.85, 3.85).opacity).toBe(0);
  });

  test('blur is written per option and never on the sharp one', () => {
    const { root } = setup();
    finish();
    expect(option(root, 4).style.filter).toBe('');
    expect(option(root, 5).style.filter).toMatch(/^blur\(/);
    expect(parseFloat(option(root, 6).style.filter.slice(5))).toBeGreaterThan(parseFloat(option(root, 5).style.filter.slice(5)));
  });

  test('side right mirrors the turn', () => {
    media.reduced = true;
    const { root, instance } = setup({ side: 'right' });
    expect(root.getAttribute('data-mk-lens-side')).toBe('right');
    expect(option(root, 5).style.transform).toMatch(/translate3d\([\d.]+px, 0(px)?, -[\d.]+px\) rotate3d\(0\.69466, 0, 0\.71934, -0\.29671rad\)/);
    instance.update({ side: 'left' });
    expect(turn(option(root, 5))).toBeCloseTo(0.29671, 4);
  });

  test('the scale turns with the ring and stops at the ends unless it loops', () => {
    media.reduced = true;
    const { root, instance } = setup();
    const path = () => root.querySelector('[data-mk-lens-major]')!.getAttribute('d')!;
    const count = () => path().split('M').length - 1;
    const before = path();
    expect(count()).toBeGreaterThan(2);
    instance.setValue('zeta');
    expect(path()).not.toBe(before);
    const mid = count();
    instance.setValue('alpha');
    expect(count()).toBeLessThan(mid);
    instance.update({ loop: true });
    expect(count()).toBeGreaterThanOrEqual(mid);
    instance.update({ ticks: false });
    expect(root.querySelector('[data-mk-lens-scale]')!.hasAttribute('hidden')).toBe(true);
    expect(root.querySelector<HTMLElement>('[data-mk-lens-mark]')!.hidden).toBe(true);
  });

  test('every option passing the mark gives it a tick, also at the first one', () => {
    const { root, instance } = setup();
    finish();
    const mark = root.querySelector('[data-mk-lens-mark]')!;
    gsap.killTweensOf(mark);
    instance.setValue('epsilon');
    expect(gsap.getTweensOf(mark)).toHaveLength(0);
    instance.setValue('alpha');
    const [tween] = gsap.globalTimeline.getChildren(true, true, false).filter((item) => item.vars.onUpdate);
    tween.progress(0.6);
    expect(gsap.getTweensOf(mark).length).toBeGreaterThan(0);
  });

  test('a drag follows the pointer at once, reports live and commits one change on release', () => {
    media.reduced = true;
    const onInput = vi.fn(), onChange = vi.fn();
    const { root, instance } = setup({ onInput, onChange });
    const events: string[] = [];
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail.value));
    pointer('pointerdown', list(root), { clientY: 200 });
    pointer('pointermove', window, { clientY: 203 });
    expect(turn(option(root, 4))).toBe(0);
    const move = pointer('pointermove', window, { clientY: 120 });
    expect(move.defaultPrevented).toBe(true);
    expect(root.hasAttribute('data-mk-dragging')).toBe(true);
    expect(turn(option(root, 4))).toBeLessThan(0);
    expect(instance.value).not.toBe('epsilon');
    expect(field(root).value).toBe(instance.value);
    expect(onInput).toHaveBeenCalledWith(instance.value);
    expect(onChange).not.toHaveBeenCalled();
    pointer('pointerup', window, { clientY: 120 });
    expect(root.hasAttribute('data-mk-dragging')).toBe(false);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(instance.value);
    expect(events).toEqual([instance.value]);
    expect(turn(option(root, instance.index))).toBe(0);
    // The drag does not leave a click behind.
    fireEvent.click(option(root, 0));
    expect(instance.value).not.toBe('alpha');
  });

  test('a drag past the end resists and comes back', () => {
    media.reduced = true;
    const { root, instance } = setup({ value: 'alpha' });
    pointer('pointerdown', list(root), { clientY: 100 });
    pointer('pointermove', window, { clientY: 900 });
    expect(turn(option(root, 0))).toBeGreaterThan(0);
    expect(turn(option(root, 0))).toBeLessThan(0.17);
    pointer('pointerup', window, { clientY: 900 });
    expect(instance.value).toBe('alpha');
    expect(turn(option(root, 0))).toBe(0);
  });

  test('a throw lands further on, with inertia, and the value is final at release', () => {
    const now = vi.spyOn(performance, 'now');
    const { root, instance } = setup({ value: 'alpha' });
    finish();
    let time = 1000;
    now.mockImplementation(() => time);
    pointer('pointerdown', list(root), { clientY: 400 });
    for (const y of [380, 340, 280, 200]) { time += 16; pointer('pointermove', window, { clientY: y }); }
    const atRelease = instance.index;
    pointer('pointerup', window, { clientY: 200 });
    expect(instance.index).toBeGreaterThan(atRelease);
    expect(field(root).value).toBe(instance.value);
    expect(turn(option(root, instance.index))).not.toBe(0);
    finish();
    expect(turn(option(root, instance.index))).toBe(0);
    now.mockRestore();
  });

  test('a pointer on the ring interrupts a move where it is', () => {
    const { root, instance } = setup();
    finish();
    instance.setValue('alpha');
    const [tween] = gsap.globalTimeline.getChildren(true, true, false).filter((item) => item.vars.onUpdate);
    tween.progress(0.5);
    const mid = turn(option(root, 0));
    expect(Math.abs(mid)).toBeGreaterThan(0);
    pointer('pointerdown', list(root), { clientY: 100 });
    expect(gsap.globalTimeline.getChildren(true, true, false)).not.toContain(tween);
    expect(turn(option(root, 0))).toBe(mid);
    pointer('pointermove', window, { clientY: 101 });
    expect(turn(option(root, 0))).toBe(mid);
  });

  test('the keyboard reaches everything, skips disabled options and writes the form', () => {
    media.reduced = true;
    const onChange = vi.fn();
    const options = [...items.slice(0, 2), { ...items[2], disabled: true }, ...items.slice(3, 7)];
    const form = document.createElement('form');
    document.body.append(form);
    const root = document.createElement('div');
    form.append(root);
    const instance = createLensPicker(root, { options, value: 'alpha', name: 'choice', onChange });
    const key = (value: string) => fireEvent.keyDown(list(root), { key: value });
    key('ArrowDown'); expect(instance.value).toBe('beta');
    key('ArrowDown'); expect(instance.value).toBe('delta');
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(new FormData(form).get('choice')).toBe('delta');
    expect(root.querySelector('[aria-selected="true"]')?.getAttribute('aria-label')).toBe('Delta, 2024');
    expect(list(root).getAttribute('aria-activedescendant')).toBe(root.querySelector('[aria-selected="true"]')?.id);
    key('ArrowUp'); expect(instance.value).toBe('beta');
    key('End'); expect(instance.value).toBe('eta');
    key('Home'); expect(instance.value).toBe('alpha');
    key('PageDown'); expect(instance.value).toBe('epsilon');
    key('PageUp'); expect(instance.value).toBe('alpha');
    key('z'); expect(instance.value).toBe('zeta');
  });

  test('the loop goes round the short way; without it an end stays put', () => {
    media.reduced = true;
    const { root, instance } = setup({ value: 'iota' });
    const onChange = vi.fn();
    root.addEventListener('mk:change', onChange);
    fireEvent.keyDown(list(root), { key: 'ArrowDown' });
    expect(instance.value).toBe('iota');
    expect(onChange).not.toHaveBeenCalled();
    instance.update({ loop: true });
    fireEvent.keyDown(list(root), { key: 'ArrowDown' });
    expect(instance.value).toBe('alpha');
    expect(option(root, 8).style.opacity).not.toBe('0');
    expect(turn(option(root, 8))).toBeLessThan(0);
  });

  test('the wheel turns the ring, settles and hands the page back at an end', () => {
    vi.useFakeTimers();
    media.reduced = true;
    const onChange = vi.fn();
    const { root, instance } = setup({ onChange });
    const wheel = (deltaY: number) => { const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }); list(root).dispatchEvent(event); return event; };
    expect(wheel(100).defaultPrevented).toBe(true);
    expect(instance.value).toBe('zeta');
    expect(onChange).not.toHaveBeenCalled();
    wheel(60);
    vi.advanceTimersByTime(160);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(instance.value);
    expect(turn(option(root, instance.index))).toBe(0);
    instance.setValue('iota');
    expect(wheel(100).defaultPrevented).toBe(false);
  });

  test('clicks choose; a disabled option shakes and stays out', () => {
    const onChange = vi.fn();
    const { root, instance } = setup({ options: [...items.slice(0, 3), { ...items[3], disabled: true }], value: 'alpha', onChange });
    finish();
    fireEvent.click(option(root, 2).firstElementChild!);
    expect(instance.value).toBe('gamma');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('gamma');
    finish();
    const disabled = option(root, 3).firstElementChild!;
    fireEvent.click(disabled);
    expect(instance.value).toBe('gamma');
    expect(gsap.getTweensOf(disabled).length).toBeGreaterThan(0);
  });

  test('disabled keeps its value and ignores every input', () => {
    media.reduced = true;
    const { root, instance } = setup({ disabled: true });
    expect(list(root).tabIndex).toBe(-1);
    expect(list(root).getAttribute('aria-disabled')).toBe('true');
    expect(field(root).disabled).toBe(true);
    fireEvent.keyDown(list(root), { key: 'ArrowDown' });
    fireEvent.click(option(root, 0));
    pointer('pointerdown', list(root), { clientY: 0 });
    pointer('pointermove', window, { clientY: 300 });
    expect(instance.value).toBe('epsilon');
    instance.update({ disabled: false });
    fireEvent.keyDown(list(root), { key: 'ArrowDown' });
    expect(instance.value).toBe('zeta');
  });

  test('form reset goes back to the first value', () => {
    media.reduced = true;
    const form = document.createElement('form');
    document.body.append(form);
    const root = document.createElement('div');
    form.append(root);
    const instance = createLensPicker(root, { options: items, value: 'beta', name: 'choice' });
    instance.setValue('zeta');
    form.reset();
    return Promise.resolve().then(() => {
      expect(instance.value).toBe('beta');
      expect(new FormData(form).get('choice')).toBe('beta');
    });
  });

  test('no options is an empty state, not a crash', () => {
    media.reduced = true;
    const { root, instance } = setup({ options: [], value: undefined });
    expect(root.querySelector('[data-mk-lens-empty]')?.textContent).toBe('Sin opciones');
    expect(instance.value).toBe('');
    expect(instance.index).toBe(-1);
    fireEvent.keyDown(list(root), { key: 'ArrowDown' });
    instance.setOptions(items.slice(0, 2));
    expect(instance.value).toBe('alpha');
    expect(root.querySelector('[data-mk-lens-empty]')).toBeNull();
  });

  test('setOptions keeps the selection when it survives', () => {
    media.reduced = true;
    const { root, instance } = setup();
    instance.setOptions([items[4], items[8]]);
    expect(instance.value).toBe('epsilon');
    expect(turn(option(root, 0))).toBe(0);
    instance.setOptions([items[8]]);
    expect(instance.value).toBe('iota');
  });

  describe('preview', () => {
    test('stacks one image per option and only the selected one shows', () => {
      media.reduced = true;
      const { root, instance } = setup({ options: shots, value: 'beta' });
      const layers = root.querySelectorAll<HTMLImageElement>('[data-mk-lens-preview] [data-mk-lens-layer]');
      expect(layers).toHaveLength(4);
      expect(shown(root).map((layer) => (layer as HTMLImageElement).alt)).toEqual(['Foto Beta']);
      instance.setValue('delta');
      expect(shown(root).map((layer) => (layer as HTMLImageElement).alt)).toEqual(['Foto Delta']);
      // The same nodes all along: nothing is loaded again.
      expect([...root.querySelectorAll('[data-mk-lens-layer]')]).toEqual([...layers]);
    });

    test('the old image stays opaque underneath until the new one covers it', () => {
      const { root, instance } = setup({ options: shots, value: 'alpha' });
      finish();
      const [first, second] = root.querySelectorAll<HTMLElement>('[data-mk-lens-layer]');
      instance.setValue('beta');
      expect(second.style.visibility).toBe('visible');
      expect(first.style.visibility).toBe('visible');
      expect(first.style.opacity).toBe('1');
      finish();
      expect(first.style.visibility).toBe('hidden');
      expect(second.style.opacity).toBe('1');
    });

    test('going back mid-fade never uncovers the frame', () => {
      const { root, instance } = setup({ options: shots, value: 'alpha' });
      finish();
      const [first, second] = root.querySelectorAll<HTMLElement>('[data-mk-lens-layer]');
      instance.setValue('beta');
      instance.setValue('alpha');
      expect(first.style.visibility).toBe('visible');
      expect(first.style.opacity).toBe('1');
      finish();
      expect(second.style.visibility).toBe('hidden');
      expect(shown(root)).toEqual([first]);
    });

    test('an authored slot is used in place and its data-value children become the layers', () => {
      media.reduced = true;
      const { root, instance } = setup({ options: items.slice(0, 2), value: 'alpha' }, '<div><div data-mk-lens-preview><video data-value="alpha"></video><b data-value="beta"></b></div></div>');
      expect(root.querySelectorAll('[data-mk-lens-preview]')).toHaveLength(1);
      expect(shown(root).map((layer) => layer.tagName)).toEqual(['VIDEO']);
      instance.setValue('beta');
      expect(shown(root).map((layer) => layer.tagName)).toEqual(['B']);
    });

    test('no images and no slot means no preview', () => {
      media.reduced = true;
      const { root, instance } = setup({ options: shots });
      expect(root.querySelector('[data-mk-lens-preview]')).not.toBeNull();
      instance.setOptions(items);
      expect(root.querySelector('[data-mk-lens-preview]')).toBeNull();
    });
  });

  test('reduced motion moves at once with no blur and keeps every function', () => {
    media.reduced = true;
    const onChange = vi.fn();
    const { root, instance } = setup({ onChange });
    expect(option(root, 5).style.filter).toBe('');
    expect(gsap.globalTimeline.getChildren(true, true, true)).toHaveLength(0);
    fireEvent.keyDown(list(root), { key: 'ArrowDown' });
    expect(gsap.globalTimeline.getChildren(true, true, true)).toHaveLength(0);
    expect(instance.value).toBe('zeta');
    expect(turn(option(root, 5))).toBe(0);
    expect(onChange).toHaveBeenCalledExactlyOnceWith('zeta');
  });

  test('destroy stops listening and leaves no animation running', () => {
    const { root, instance } = setup();
    instance.setValue('alpha');
    pointer('pointerdown', list(root), { clientY: 10 });
    const node = option(root, 0);
    instance.destroy();
    expect(gsap.globalTimeline.getChildren(true, true, true)).toHaveLength(0);
    const style = node.style.transform;
    pointer('pointermove', window, { clientY: 300 });
    expect(node.style.transform).toBe(style);
  });

  test('the element maps attributes, updates in place and keeps its value across reconnects', () => {
    media.reduced = true;
    defineLensPicker();
    const element = document.createElement('mk-lens-picker') as MkLensPickerElement;
    element.setAttribute('options', JSON.stringify(items));
    element.setAttribute('value', 'beta');
    element.setAttribute('side', 'right');
    document.body.append(element);
    const engine = element.instance;
    expect(element.value).toBe('beta');
    expect(element.getAttribute('data-mk-lens-side')).toBe('right');
    element.setValue('gamma');
    element.setAttribute('radius', '300');
    element.setAttribute('ticks', 'false');
    expect(element.instance).toBe(engine);
    expect(element.value).toBe('gamma');
    expect(element.querySelector('[data-mk-lens-scale]')!.hasAttribute('hidden')).toBe(true);
    element.setAttribute('value', 'delta');
    expect(element.value).toBe('delta');
    element.remove();
    document.body.append(element);
    expect(element.value).toBe('delta');
    element.setOptions(['Uno', 'Dos']);
    expect(element.querySelectorAll('[role="option"]')).toHaveLength(2);
    element.remove();
  });

  test('React renders on the server with nothing, then controls the value', () => {
    expect(renderToString(<LensPicker />)).toContain('mk-lens-picker');
    media.reduced = true;
    const onChange = vi.fn();
    const view = render(<LensPicker options={items} value="beta" onChange={onChange} data-testid="lens"><div data-mk-lens-preview /></LensPicker>);
    const root = view.getByTestId('lens');
    expect(root.querySelector('[aria-selected="true"]')?.getAttribute('aria-label')).toBe('Beta, 2024');
    view.rerender(<LensPicker options={items} value="gamma" onChange={onChange} data-testid="lens"><div data-mk-lens-preview /></LensPicker>);
    expect(root.querySelector('[aria-selected="true"]')?.getAttribute('aria-label')).toBe('Gamma, 2024');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(root.querySelector('[role="listbox"]')!, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledExactlyOnceWith('delta');
    // The parent kept "gamma": the ring goes back to what it was told.
    expect(root.querySelector('[aria-selected="true"]')?.getAttribute('aria-label')).toBe('Gamma, 2024');
    view.rerender(<LensPicker options={items} value="gamma" radius={300} data-testid="lens" />);
    expect(root.querySelector('[data-mk-lens-ring]')).not.toBeNull();
    view.unmount();
  });
});
