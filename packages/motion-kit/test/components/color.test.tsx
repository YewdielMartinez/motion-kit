import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createColorSlider } from '../../src/components/color-slider/engine';
import { ColorSlider } from '../../src/components/color-slider/react';
import { createColorArea } from '../../src/components/color-area/engine';
import { ColorArea } from '../../src/components/color-area/react';
import { createColorField } from '../../src/components/color-field/engine';
import { ColorField } from '../../src/components/color-field/react';
import { createColorPicker } from '../../src/components/color-picker/engine';
import { ColorPicker } from '../../src/components/color-picker/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html = '<div class="mk-color-slider"></div>') => mount(html).firstElementChild as HTMLElement;

describe('color slider', () => {
  test('a hue slider: native range, Spanish name, value text and a rainbow track', () => {
    const root = host();
    createColorSlider(root, { value: '#ff8800' });
    const input = root.querySelector<HTMLInputElement>('input[type="range"][data-mk-color-input]')!;
    expect([input.min, input.max, input.step, input.value]).toEqual(['0', '360', '1', '32']);
    expect(input.getAttribute('aria-label')).toBe('Tono');
    expect(input.getAttribute('aria-valuetext')).toBe('32°');
    expect(root.style.getPropertyValue('--mk-color-track')).toContain('rgb(255 0 0)');
    expect(root.style.getPropertyValue('--mk-color-thumb')).toBe('rgb(255 136 0)');
    expect(root.querySelector('[data-mk-color-thumb] [data-mk-color-loupe]')).not.toBeNull();
  });

  test('moving the input changes the colour; change commits once', () => {
    const root = host();
    const onInput = vi.fn();
    const onChange = vi.fn();
    const events: unknown[] = [];
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail.value));
    const slider = createColorSlider(root, { value: '#ff8800', onInput, onChange });
    const input = root.querySelector<HTMLInputElement>('input[data-mk-color-input]')!;
    input.value = '200';
    fireEvent.input(input);
    expect(slider.value).toBe('#00aaff');
    expect(onInput).toHaveBeenLastCalledWith('#00aaff', expect.objectContaining({ h: 200 }));
    fireEvent.change(input);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(events).toEqual(['#00aaff']);
  });

  test('alpha: 0–1 in hundredths over a checkerboard; percent text', () => {
    const root = host();
    createColorSlider(root, { channel: 'alpha', value: '#ff880080', showValue: true });
    const input = root.querySelector<HTMLInputElement>('input[data-mk-color-input]')!;
    expect([input.min, input.max, input.step]).toEqual(['0', '1', '0.01']);
    expect(input.getAttribute('aria-label')).toBe('Opacidad');
    expect(root.querySelector('output[data-mk-color-output]')!.textContent).toBe('50 %');
  });

  test('setColor(…, false) moves the thumb without callbacks; name submits the hex', () => {
    const root = host('<form><div class="mk-color-slider"></div></form>').querySelector<HTMLElement>('.mk-color-slider')!;
    const onInput = vi.fn();
    const slider = createColorSlider(root, { value: '#ff8800', name: 'color', onInput });
    slider.setColor('hsl(120 100% 50%)', false);
    expect(root.querySelector<HTMLInputElement>('input[data-mk-color-input]')!.value).toBe('120');
    expect(onInput).not.toHaveBeenCalled();
    expect(new FormData(root.closest('form')!).get('color')).toBe('#00ff00');
  });

  test('vertical orientation and destroy', () => {
    const root = host();
    const before = root.outerHTML;
    const slider = createColorSlider(root, { orientation: 'vertical', channel: 'brightness', value: '#ff8800' });
    expect(root.dataset.mkOrientation).toBe('vertical');
    expect(root.querySelector('input')!.getAttribute('aria-orientation')).toBe('vertical');
    slider.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React: controlled value follows the prop without calling onInput', () => {
    const onInput = vi.fn();
    const view = render(<ColorSlider value="#ff8800" onInput={onInput} />);
    view.rerender(<ColorSlider value="#00aaff" onInput={onInput} />);
    expect(view.container.querySelector<HTMLInputElement>('input[data-mk-color-input]')!.value).toBe('200');
    expect(onInput).not.toHaveBeenCalled();
  });
});

const box = (element: Element, width = 200, height = 100) => {
  element.getBoundingClientRect = () => ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
};
const pointer = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, buttons: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));

describe('color area', () => {
  test('two labelled ranges hold saturation and brightness; the thumb sits at the colour', () => {
    const root = host('<div class="mk-color-area"></div>');
    createColorArea(root, { value: '#ff8800' });
    const [x, y] = [...root.querySelectorAll<HTMLInputElement>('input[data-mk-color-input]')];
    expect([x!.dataset.mkColorInput, x!.getAttribute('aria-label'), x!.value]).toEqual(['x', 'Saturación', '100']);
    expect([y!.dataset.mkColorInput, y!.getAttribute('aria-label'), y!.value]).toEqual(['y', 'Brillo', '100']);
    expect(x!.getAttribute('aria-roledescription')).toBe('selector de color 2D');
    expect(x!.getAttribute('aria-valuetext')).toBe('Saturación 100 %, brillo 100 %');
    expect(root.style.getPropertyValue('--mk-color-x')).toBe('1');
    expect(root.style.getPropertyValue('--mk-color-y')).toBe('0');
    expect(root.style.getPropertyValue('--mk-color-area')).toContain('hsl(32 100% 50%)');
  });

  test('pointer: down jumps, move follows, up commits once', () => {
    const root = host('<div class="mk-color-area"></div>');
    const onChange = vi.fn();
    const area = createColorArea(root, { value: '#ff8800', onChange });
    const surface = root.querySelector('[data-mk-color-area-surface]')!;
    box(surface);
    pointer(surface, 'pointerdown', 50, 25);
    expect([area.color.s, area.color.v]).toEqual([25, 75]);
    pointer(surface, 'pointermove', 100, 50);
    expect([area.color.s, area.color.v]).toEqual([50, 50]);
    expect(onChange).not.toHaveBeenCalled();
    pointer(surface, 'pointerup', 100, 50);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(area.color.h).toBe(32);
  });

  test('keyboard: arrows move both axes from either input, Shift ×10, each key commits', () => {
    const root = host('<div class="mk-color-area"></div>');
    const onChange = vi.fn();
    const area = createColorArea(root, { value: '#ff8800', onChange });
    const x = root.querySelector<HTMLInputElement>('input[data-mk-color-input="x"]')!;
    x.focus();
    fireEvent.keyDown(x, { key: 'ArrowLeft' });
    fireEvent.keyDown(x, { key: 'ArrowDown', shiftKey: true });
    expect([area.color.s, area.color.v]).toEqual([99, 90]);
    fireEvent.keyDown(x, { key: 'Home' });
    expect(area.color.s).toBe(0);
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  test('setColor with another hue repaints the area; destroy restores', () => {
    const root = host('<div class="mk-color-area"></div>');
    const before = root.outerHTML;
    const area = createColorArea(root, { value: '#ff8800' });
    area.setColor('#00aaff', false);
    expect(root.style.getPropertyValue('--mk-color-area')).toContain('hsl(200 100% 50%)');
    area.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React: a controlled value', () => {
    const view = render(<ColorArea value="#ff8800" />);
    view.rerender(<ColorArea value="#00aaff" />);
    expect(view.container.querySelector<HTMLElement>('.mk-color-area')!.style.getPropertyValue('--mk-color-area')).toContain('hsl(200 100% 50%)');
  });
});

describe('color field', () => {
  test('a swatch and a text input normalised to the format', () => {
    const root = host('<div class="mk-color-field"></div>');
    createColorField(root, { value: 'rgb(255 136 0)' });
    const input = root.querySelector<HTMLInputElement>('input[data-mk-color-text]')!;
    expect(input.value).toBe('#ff8800');
    expect(input.getAttribute('aria-label')).toBe('Color');
    expect(root.querySelector('[data-mk-color-swatch]')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.style.getPropertyValue('--mk-color-swatch')).toBe('rgb(255 136 0)');
  });

  test('Enter commits a valid colour; blur reverts an invalid one with a message', () => {
    const root = host('<div class="mk-color-field"></div>');
    const onChange = vi.fn();
    const field = createColorField(root, { value: '#ff8800', onChange });
    const input = root.querySelector<HTMLInputElement>('input[data-mk-color-text]')!;
    input.value = 'hsl(200 100% 50%)';
    fireEvent.input(input);
    expect(root.style.getPropertyValue('--mk-color-swatch')).toBe('rgb(0 170 255)');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('#00aaff');
    expect(field.value).toBe('#00aaff');
    expect(onChange).toHaveBeenCalledTimes(1);
    input.value = 'naranja';
    fireEvent.input(input);
    expect(root.hasAttribute('data-mk-unparsed')).toBe(true);
    fireEvent.blur(input);
    expect(input.value).toBe('#00aaff');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Color no válido');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('rgb format; alpha dropped unless alpha is on', () => {
    const rgb = host('<div class="mk-color-field"></div>');
    createColorField(rgb, { value: '#ff8800', format: 'rgb' });
    expect(rgb.querySelector('input')!.value).toBe('rgb(255 136 0)');
    const opaque = host('<div class="mk-color-field"></div>');
    expect(createColorField(opaque, { value: '#ff880080' }).value).toBe('#ff8800');
    const translucent = host('<div class="mk-color-field"></div>');
    expect(createColorField(translucent, { value: '#ff880080', alpha: true }).value).toBe('#ff880080');
  });

  test('an authored input is reused and restored', () => {
    const root = host('<label class="mk-color-field">Fondo <input name="fondo" value="#123456"></label>');
    const before = root.outerHTML;
    const field = createColorField(root);
    expect(field.value).toBe('#123456');
    expect(root.querySelectorAll('input').length).toBe(1);
    expect(root.querySelector('input')!.hasAttribute('aria-label')).toBe(false);
    field.destroy();
    expect(root.outerHTML).toBe(before);
    expect(root.querySelector('input')!.value).toBe('#123456');
  });

  test('React: a controlled value', () => {
    const view = render(<ColorField value="#ff8800" />);
    view.rerender(<ColorField value="#00aaff" />);
    expect(view.container.querySelector('input')!.value).toBe('#00aaff');
  });
});

describe('color picker', () => {
  test('inline: area, hue, field and swatches stay in sync', () => {
    const root = host('<div class="mk-color-picker"></div>');
    const onInput = vi.fn();
    const picker = createColorPicker(root, { inline: true, value: '#ff8800', onInput });
    expect(root.querySelector('dialog')).toBeNull();
    const hue = root.querySelector<HTMLInputElement>('.mk-color-slider input[data-mk-color-input]')!;
    hue.value = '200';
    fireEvent.input(hue);
    expect(picker.value).toBe('#00aaff');
    expect(root.querySelector<HTMLInputElement>('.mk-color-field input')!.value).toBe('#00aaff');
    expect(root.querySelector<HTMLElement>('.mk-color-area')!.style.getPropertyValue('--mk-color-area')).toContain('hsl(200 100% 50%)');
    expect(onInput).toHaveBeenLastCalledWith('#00aaff', expect.objectContaining({ h: 200 }));
  });

  test('a preset commits, marks itself pressed and moves the other controls', () => {
    const root = host('<div class="mk-color-picker"></div>');
    const onChange = vi.fn();
    const picker = createColorPicker(root, { inline: true, value: '#ff8800', swatches: ['#00aaff', '#22c55e'], onChange });
    const preset = root.querySelector<HTMLButtonElement>('[data-mk-color-preset][aria-label="#22c55e"]')!;
    preset.click();
    expect(picker.value).toBe('#22c55e');
    expect(preset.getAttribute('aria-pressed')).toBe('true');
    expect(onChange).toHaveBeenCalledWith('#22c55e', expect.anything());
    expect(root.querySelector<HTMLInputElement>('.mk-color-field input')!.value).toBe('#22c55e');
  });

  test('listeners on the picker hear only the picker', () => {
    const root = host('<div class="mk-color-picker"></div>');
    const heard: string[] = [];
    root.addEventListener('mk:change', (event) => heard.push((event.target as HTMLElement).className));
    createColorPicker(root, { inline: true, value: '#ff8800' });
    const hue = root.querySelector<HTMLInputElement>('.mk-color-slider input[data-mk-color-input]')!;
    hue.value = '200';
    fireEvent.input(hue);
    fireEvent.change(hue);
    expect(heard).toEqual(['mk-color-picker']);
  });

  test('popover: the swatch button opens an anchored dialog; Escape closes and refocuses it', () => {
    const root = host('<div class="mk-color-picker"></div>');
    const picker = createColorPicker(root, { value: '#ff8800', label: 'Color del evento' });
    const trigger = root.querySelector<HTMLButtonElement>('button[data-mk-color-trigger]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Color del evento: #ff8800');
    expect(trigger.textContent).toBe('#ff8800');
    trigger.focus();
    trigger.click();
    expect(picker.isOpen).toBe(true);
    expect(root.querySelector('dialog[data-mk-color-panel]')!.hasAttribute('open')).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    root.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(picker.isOpen).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  test('alpha adds an opacity slider; the eyedropper shows only where the browser has one', () => {
    const plain = host('<div class="mk-color-picker"></div>');
    createColorPicker(plain, { inline: true });
    expect(plain.querySelectorAll('.mk-color-slider').length).toBe(1);
    expect(plain.querySelector('[data-mk-color-eyedropper]')).toBeNull();
    (window as unknown as { EyeDropper?: unknown }).EyeDropper = class {
      open() {
        return Promise.resolve({ sRGBHex: '#123456' });
      }
    };
    const full = host('<div class="mk-color-picker"></div>');
    createColorPicker(full, { inline: true, alpha: true });
    expect(full.querySelectorAll('.mk-color-slider').length).toBe(2);
    expect(full.querySelector('[data-mk-color-eyedropper]')).not.toBeNull();
    delete (window as unknown as { EyeDropper?: unknown }).EyeDropper;
  });

  test('the eyedropper sets the colour it picks', async () => {
    (window as unknown as { EyeDropper?: unknown }).EyeDropper = class {
      open() {
        return Promise.resolve({ sRGBHex: '#123456' });
      }
    };
    const root = host('<div class="mk-color-picker"></div>');
    const onChange = vi.fn();
    const picker = createColorPicker(root, { inline: true, onChange });
    root.querySelector<HTMLButtonElement>('[data-mk-color-eyedropper]')!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(picker.value).toBe('#123456');
    expect(onChange).toHaveBeenCalledWith('#123456', expect.anything());
    delete (window as unknown as { EyeDropper?: unknown }).EyeDropper;
  });

  test('destroy restores the root; React follows a controlled value', () => {
    const root = host('<div class="mk-color-picker"></div>');
    const before = root.outerHTML;
    createColorPicker(root, { value: '#ff8800' }).destroy();
    expect(root.outerHTML).toBe(before);
    const view = render(<ColorPicker inline value="#ff8800" />);
    view.rerender(<ColorPicker inline value="#00aaff" />);
    expect(view.container.querySelector<HTMLInputElement>('.mk-color-field input')!.value).toBe('#00aaff');
  });
});

describe('color popover motion', () => {
  test('the panel is styled by class and its sections flow in like a menu', () => {
    media.reduced = false;
    const root = host('<div class="mk-color-picker"></div>');
    createColorPicker(root, { value: '#ff8800', alpha: true });
    root.querySelector<HTMLButtonElement>('button[data-mk-color-trigger]')!.click();
    const dialog = root.querySelector('dialog')!;
    expect(dialog.classList.contains('mk-color-panel')).toBe(true);
    const sections = [...dialog.querySelector('[data-mk-color-panel-body]')!.children] as HTMLElement[];
    expect(sections.length).toBe(5);
    for (const section of sections) expect(section.style.opacity).toBe('0');
  });

  test('near the top edge the area loupe flips below the thumb', () => {
    const root = host('<div class="mk-color-area"></div>');
    const area = createColorArea(root, { value: '#ff8800' });
    expect(root.hasAttribute('data-mk-loupe-below')).toBe(false);
    box(root.querySelector('[data-mk-color-area-surface]')!, 200, 200);
    area.setColor('#ff8801', false);
    expect(root.hasAttribute('data-mk-loupe-below')).toBe(true);
    area.setColor('#804400', false);
    expect(root.hasAttribute('data-mk-loupe-below')).toBe(false);
  });
});
