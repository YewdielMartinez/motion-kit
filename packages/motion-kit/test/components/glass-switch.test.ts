import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { createGlassSwitch, rubberBand, settleChecked } from '../../src/components/glass-switch/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const setup = (html = '<label class="mk-glass-switch">Wi-Fi</label>') => mount(html).firstElementChild as HTMLElement;
const inputOf = (root: HTMLElement) => root.querySelector('input') as HTMLInputElement;
const rail = (root: HTMLElement) => root.querySelector('[data-mk-glass-switch-track]') as HTMLElement;
const thumb = (root: HTMLElement) => root.querySelector('[data-mk-glass-switch-thumb]') as HTMLElement;
const progress = (root: HTMLElement) => root.style.getPropertyValue('--mk-glass-switch-p');

describe('glass-switch', () => {
  for (const reduced of [false, true]) {
    test(`destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = mount('<label class="mk-glass-switch"></label>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = createGlassSwitch(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }

  test('destroy() puts an authored checkbox back as it was', () => {
    const root = setup('<label class="mk-glass-switch"><input type="checkbox" /> Wi-Fi</label>');
    const before = root.outerHTML;
    const instance = createGlassSwitch(root, { checked: true, name: 'wifi', icons: 'theme' });
    expect(inputOf(root).checked).toBe(true);
    instance.destroy();
    expect(inputOf(root).checked).toBe(false);
    expect(root.outerHTML).toBe(before);
  });

  test('builds a native checkbox with role switch inside a track with fill and thumb', () => {
    const root = setup();
    const toggle = createGlassSwitch(root);
    const input = inputOf(root);
    expect(input.type).toBe('checkbox');
    expect(input.getAttribute('role')).toBe('switch');
    expect(toggle.input).toBe(input);
    expect(toggle.checked).toBe(false);
    expect(rail(root).getAttribute('aria-hidden')).toBe('true');
    expect(rail(root).querySelector('[data-mk-glass-switch-fill]')).not.toBeNull();
    expect(thumb(root)).not.toBeNull();
    expect(root.getAttribute('data-mk-size')).toBe('md');
    expect(input.id).toMatch(/^mk-glass-switch-\d+$/);
  });

  test('names the switch: a wrapping label wins, otherwise the text or the label option', () => {
    const wrapped = setup();
    createGlassSwitch(wrapped);
    expect(inputOf(wrapped).hasAttribute('aria-label')).toBe(false);

    const plain = setup('<div class="mk-glass-switch">Modo avión</div>');
    createGlassSwitch(plain);
    expect(inputOf(plain).getAttribute('aria-label')).toBe('Modo avión');

    const named = setup('<div class="mk-glass-switch"></div>');
    createGlassSwitch(named, { label: 'Modo oscuro' });
    expect(inputOf(named).getAttribute('aria-label')).toBe('Modo oscuro');
  });

  test('form options reach the checkbox', () => {
    const root = setup();
    createGlassSwitch(root, { name: 'wifi', value: 'si', required: true, disabled: true });
    const input = inputOf(root);
    expect(input.name).toBe('wifi');
    expect(input.value).toBe('si');
    expect(input.required).toBe(true);
    expect(input.disabled).toBe(true);
  });

  test('checked option sets the state, the data attribute and the progress variable', () => {
    media.reduced = true;
    const root = setup();
    const toggle = createGlassSwitch(root, { checked: true });
    expect(toggle.checked).toBe(true);
    expect(inputOf(root).checked).toBe(true);
    expect(root.hasAttribute('data-mk-checked')).toBe(true);
    expect(progress(root)).toBe('1');
    const off = setup();
    createGlassSwitch(off);
    expect(progress(off)).toBe('0');
    expect(off.hasAttribute('data-mk-checked')).toBe(false);
  });

  test('size falls back to md when invalid; icons "theme" adds a sun and a moon', () => {
    const root = setup();
    createGlassSwitch(root, { size: 'xl' as never, icons: 'theme' });
    expect(root.getAttribute('data-mk-size')).toBe('md');
    expect(root.getAttribute('data-mk-icons')).toBe('theme');
    expect(thumb(root).querySelector('[data-mk-glass-switch-icon="sun"]')).not.toBeNull();
    expect(thumb(root).querySelector('[data-mk-glass-switch-icon="moon"]')).not.toBeNull();
    const small = setup();
    createGlassSwitch(small, { size: 'sm' });
    expect(small.getAttribute('data-mk-size')).toBe('sm');
    expect(small.hasAttribute('data-mk-icons')).toBe(false);
    expect(thumb(small).querySelector('svg')).toBeNull();
  });

  test('toggle() flips the state and fires change, onChange and mk:change', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const native = vi.fn();
    const details: unknown[] = [];
    root.addEventListener('mk:change', (e) => details.push((e as CustomEvent).detail));
    const toggle = createGlassSwitch(root, { onChange });
    inputOf(root).addEventListener('change', native);
    toggle.toggle();
    expect(toggle.checked).toBe(true);
    expect(native).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(details).toEqual([{ checked: true }]);
    expect(progress(root)).toBe('1');
    expect(root.hasAttribute('data-mk-checked')).toBe(true);
    toggle.toggle();
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(details).toEqual([{ checked: true }, { checked: false }]);
  });

  test('setChecked is silent by default, notifies on request and ignores a repeat', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const toggle = createGlassSwitch(root, { onChange });
    toggle.setChecked(true);
    expect(toggle.checked).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(progress(root)).toBe('1');
    toggle.setChecked(true, true);
    expect(onChange).not.toHaveBeenCalled();
    toggle.setChecked(false, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(false);
    toggle.toggle(false);
    expect(toggle.checked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('a user click on the label toggles the checkbox natively and emits once', () => {
    media.reduced = true;
    const root = setup();
    const changes: boolean[] = [];
    root.addEventListener('mk:change', (e) => changes.push((e as CustomEvent).detail.checked));
    const toggle = createGlassSwitch(root);
    root.click();
    expect(toggle.checked).toBe(true);
    expect(changes).toEqual([true]);
    inputOf(root).click();
    expect(toggle.checked).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  test('a click on a non-label root is forwarded to the checkbox', () => {
    media.reduced = true;
    const root = setup('<div class="mk-glass-switch">Wi-Fi</div>');
    const toggle = createGlassSwitch(root);
    root.click();
    expect(toggle.checked).toBe(true);
    thumb(root).click();
    expect(toggle.checked).toBe(false);
  });

  test('disabled ignores clicks, toggles from the instance still follow the checkbox state', () => {
    media.reduced = true;
    const root = setup('<div class="mk-glass-switch">Wi-Fi</div>');
    const onChange = vi.fn();
    const toggle = createGlassSwitch(root, { disabled: true, onChange });
    root.click();
    thumb(root).click();
    expect(toggle.checked).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a form reports the switch only when it is on', () => {
    media.reduced = true;
    const host = setup('<form><label class="mk-glass-switch">Wi-Fi</label></form>');
    const root = host.firstElementChild as HTMLElement;
    const toggle = createGlassSwitch(root, { name: 'wifi' });
    expect(new FormData(host as HTMLFormElement).get('wifi')).toBeNull();
    toggle.toggle();
    expect(new FormData(host as HTMLFormElement).get('wifi')).toBe('on');
  });

  test('keyboard: Space presses the thumb (data-mk-pressed) and releasing clears it', () => {
    const root = setup();
    createGlassSwitch(root);
    const input = inputOf(root);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(root.hasAttribute('data-mk-pressed')).toBe(true);
    input.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(root.hasAttribute('data-mk-pressed')).toBe(false);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    input.dispatchEvent(new Event('blur'));
    expect(root.hasAttribute('data-mk-pressed')).toBe(false);
  });

  test('the thumb turns into a glass lens unless solid', () => {
    const lens = setup();
    const a = createGlassSwitch(lens);
    expect(thumb(lens).hasAttribute('data-mk-liquid')).toBe(true);
    a.destroy();
    expect(lens.querySelector('[data-mk-glass-switch-thumb]')).toBeNull();
    const solid = setup();
    createGlassSwitch(solid, { solid: true });
    expect(thumb(solid).hasAttribute('data-mk-liquid')).toBe(false);
  });

  describe('dragging', () => {
    function drag(options = {}, html = '<label class="mk-glass-switch">Wi-Fi</label>') {
      media.reduced = true;
      const root = setup(html);
      const toggle = createGlassSwitch(root, options);
      Object.defineProperty(rail(root), 'clientWidth', { configurable: true, value: 100 });
      Object.defineProperty(thumb(root), 'offsetWidth', { configurable: true, value: 20 });
      const changes: boolean[] = [];
      root.addEventListener('mk:change', (e) => changes.push((e as CustomEvent).detail.checked));
      // jsdom events are instant: give each one a believable time so the release speed is realistic.
      let clock = 0;
      const pointer = (type: string, x: number) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 });
        Object.defineProperty(event, 'pointerId', { value: 1 });
        Object.defineProperty(event, 'timeStamp', { value: (clock += 100) });
        rail(root).dispatchEvent(event);
      };
      return { root, toggle, changes, pointer };
    }

    test('dragging past the middle turns it on and the progress follows the pointer', () => {
      const { root, toggle, changes, pointer } = drag();
      pointer('pointerdown', 0);
      expect(root.hasAttribute('data-mk-pressed')).toBe(true);
      pointer('pointermove', 40);
      expect(Number(progress(root))).toBeCloseTo(0.5, 5);
      pointer('pointermove', 60);
      expect(Number(progress(root))).toBeCloseTo(0.75, 5);
      pointer('pointerup', 60);
      expect(root.hasAttribute('data-mk-pressed')).toBe(false);
      expect(toggle.checked).toBe(true);
      expect(changes).toEqual([true]);
      expect(progress(root)).toBe('1');
    });

    test('a short drag springs back without changing, and no change event fires', () => {
      const { root, toggle, changes, pointer } = drag();
      pointer('pointerdown', 0);
      pointer('pointermove', 10);
      pointer('pointerup', 10);
      expect(toggle.checked).toBe(false);
      expect(changes).toEqual([]);
      expect(progress(root)).toBe('0');
    });

    test('rubber band keeps the thumb within a hair of the ends', () => {
      const { root, pointer } = drag();
      pointer('pointerdown', 0);
      pointer('pointermove', 400);
      expect(Number(progress(root))).toBeLessThanOrEqual(1.12);
      pointer('pointermove', -400);
      expect(Number(progress(root))).toBeGreaterThanOrEqual(-0.12);
      pointer('pointerup', -400);
    });

    test('dragging back from on turns it off', () => {
      const { toggle, changes, pointer } = drag({ checked: true });
      pointer('pointerdown', 100);
      pointer('pointermove', 40);
      pointer('pointerup', 40);
      expect(toggle.checked).toBe(false);
      expect(changes).toEqual([false]);
    });

    test('pointercancel after a drag keeps the previous state', () => {
      const { toggle, changes, pointer } = drag();
      pointer('pointerdown', 0);
      pointer('pointermove', 70);
      pointer('pointercancel', 70);
      expect(toggle.checked).toBe(false);
      expect(changes).toEqual([]);
    });

    test('the click that follows a drag does not toggle it back', () => {
      const { root, toggle, pointer } = drag({}, '<div class="mk-glass-switch">Wi-Fi</div>');
      pointer('pointerdown', 0);
      pointer('pointermove', 70);
      pointer('pointerup', 70);
      expect(toggle.checked).toBe(true);
      thumb(root).click();
      expect(toggle.checked).toBe(true);
      thumb(root).click();
      expect(toggle.checked).toBe(false);
    });

    test('a disabled switch cannot be dragged', () => {
      const { root, toggle, pointer } = drag({ disabled: true });
      pointer('pointerdown', 0);
      pointer('pointermove', 70);
      pointer('pointerup', 70);
      expect(toggle.checked).toBe(false);
      expect(root.hasAttribute('data-mk-pressed')).toBe(false);
    });
  });

  describe('pure helpers', () => {
    test('settleChecked decides by position and a little of the speed', () => {
      expect(settleChecked(0.6, 0)).toBe(true);
      expect(settleChecked(0.4, 0)).toBe(false);
      expect(settleChecked(0.5, 0)).toBe(true);
      expect(settleChecked(0.4, 2)).toBe(true);
      expect(settleChecked(0.6, -2)).toBe(false);
    });

    test('rubberBand is the identity inside the range and resists beyond it', () => {
      expect(rubberBand(0)).toBe(0);
      expect(rubberBand(0.37)).toBe(0.37);
      expect(rubberBand(1)).toBe(1);
      expect(rubberBand(1.2)).toBeCloseTo(1.05, 6);
      expect(rubberBand(-0.2)).toBeCloseTo(-0.05, 6);
      expect(rubberBand(5)).toBe(1.12);
      expect(rubberBand(-5)).toBe(-0.12);
    });
  });

  test('destroy() stops reacting to input and removes created parts', () => {
    media.reduced = true;
    const root = setup();
    const onChange = vi.fn();
    const toggle = createGlassSwitch(root, { onChange });
    toggle.destroy();
    expect(root.querySelector('input')).toBeNull();
    toggle.setChecked(true, true);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a null root returns an inert instance', () => {
    const toggle = createGlassSwitch(null);
    expect(toggle.checked).toBe(false);
    expect(toggle.input).toBeNull();
    expect(() => {
      toggle.setChecked(true);
      toggle.toggle();
      toggle.destroy();
    }).not.toThrow();
  });
});

describe('glass-switch: the thumb keeps its CSS position while it squashes', () => {
  test('pressing never writes translate: none (it would freeze the thumb until the wobble ends)', async () => {
    const { createGlassSwitch } = await import('../../src/components/glass-switch/engine');
    document.body.innerHTML = '<label class="mk-glass-switch">Wi-Fi</label>';
    const root = document.querySelector<HTMLElement>('.mk-glass-switch')!;
    const instance = createGlassSwitch(root, { solid: true });
    const rail = root.querySelector<HTMLElement>('[data-mk-glass-switch-thumb]')!.parentElement!;
    const thumb = root.querySelector<HTMLElement>('[data-mk-glass-switch-thumb]')!;
    rail.setPointerCapture = () => {};
    rail.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, bubbles: true, clientX: 10 }));
    instance.setChecked(true);
    await new Promise((done) => setTimeout(done, 120));
    expect(thumb.style.translate).not.toBe('none');
    expect(thumb.style.transform).toBe('');
    instance.destroy();
  });
});
