import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useRef, useState } from 'react';
import { createSignaturePad, type SignatureData, type SignaturePadInstance } from '../../src/components/signature-pad/engine';
import { SignaturePad } from '../../src/components/signature-pad/react';
import { defineSignaturePad, type MkSignaturePadElement } from '../../src/components/signature-pad/element';
import { media } from '../setup';

const sample = (): SignatureData => ({ version: 1, strokes: [{ color: '#123456', width: 2.5, points: [{ x: 0.1, y: 0.2 }, { x: 0.4, y: 0.6 }, { x: 0.8, y: 0.3 }] }] });
let instances: SignaturePadInstance[];
beforeEach(() => { media.reduced = true; instances = []; });
afterEach(() => { cleanup(); for (const instance of instances) instance.destroy(); document.body.innerHTML = ''; media.reduced = false; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function mount(options: Parameters<typeof createSignaturePad>[1] = {}) {
  const root = document.createElement('div');
  root.className = 'mk-signature-pad';
  document.body.append(root);
  const instance = createSignaturePad(root, options);
  instances.push(instance);
  const surface = root.querySelector<HTMLElement>('[data-mk-signature-surface]')!;
  box(surface);
  return { root, surface, instance };
}
function box(surface: Element, width = 400, height = 200) {
  surface.getBoundingClientRect = () => ({ left: 10, top: 20, width, height, right: 10 + width, bottom: 20 + height, x: 10, y: 20, toJSON() {} });
}
function pointer(target: EventTarget, type: string, x: number, y: number, pointerId = 1, extra: Record<string, unknown> = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y });
  Object.defineProperties(event, Object.fromEntries(Object.entries({ pointerId, isPrimary: true, ...extra }).map(([name, value]) => [name, { value }])));
  target.dispatchEvent(event);
}
function draw(surface: HTMLElement, offset = 0) {
  pointer(surface, 'pointerdown', 50 + offset, 60);
  pointer(window, 'pointermove', 110 + offset, 120);
  pointer(window, 'pointermove', 190 + offset, 80);
  pointer(window, 'pointerup', 250 + offset, 100);
}

describe('signature-pad engine', () => {
  test('form reset restores initial data and history, observes cancellation, and stops after destroy', async () => {
    const form = document.createElement('form');
    const root = document.createElement('div');
    form.append(root); document.body.append(form);
    const onChange = vi.fn();
    const instance = createSignaturePad(root, { data: sample(), name: 'signature', onChange });
    instances.push(instance);
    instance.clear(); onChange.mockClear();
    form.reset();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(instance.data).toEqual(sample());
    expect(instance.canUndo).toBe(false);
    expect(instance.canRedo).toBe(false);
    expect(JSON.parse(String(new FormData(form).get('signature')))).toEqual(sample());
    expect(onChange).toHaveBeenCalledWith(sample(), expect.objectContaining({ reason: 'reset' }));
    instance.clear(); onChange.mockClear();
    form.addEventListener('reset', event => event.preventDefault(), { once: true });
    form.reset();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(instance.isEmpty).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    form.reset(); instance.destroy();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(onChange).not.toHaveBeenCalled();
    expect(root.childElementCount).toBe(0);
  });

  test('throwing canvas implementations resolve PNG exports as unavailable', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => { throw new Error('Unavailable'); });
    const { instance } = mount({ data: sample() });
    await expect(instance.exportPNG()).resolves.toBeNull();
  });

  test('is inert without a root', async () => {
    const instance = createSignaturePad(null);
    expect(instance.exportData()).toEqual({ version: 1, strokes: [] });
    expect(instance.importData(sample())).toBe(false);
    expect(await instance.exportPNG()).toBeNull();
    instance.undo(); instance.redo(); instance.clear(); instance.destroy(); instance.destroy();
  });

  test('draws a normalized smoothed stroke, captures only the active pointer and emits once on completion', () => {
    const onChange = vi.fn();
    const { root, surface, instance } = mount({ onChange, name: 'firma', color: '#123456' });
    const capture = surface.setPointerCapture = vi.fn();
    const release = surface.releasePointerCapture = vi.fn();
    const events: unknown[] = [];
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail));
    pointer(surface, 'pointerdown', 50, 60);
    pointer(window, 'pointermove', 390, 190, 2);
    pointer(window, 'pointerup', 390, 190, 2);
    expect(instance.isEmpty).toBe(true);
    pointer(window, 'pointermove', 110, 120);
    pointer(window, 'pointermove', 190, 80);
    pointer(window, 'pointerup', 250, 100);
    expect(capture).toHaveBeenCalledWith(1);
    expect(release).toHaveBeenCalledWith(1);
    expect(instance.data.strokes[0]!.points).toEqual([{ x: 0.1, y: 0.2 }, { x: 0.25, y: 0.5 }, { x: 0.45, y: 0.3 }, { x: 0.6, y: 0.4 }]);
    expect(root.querySelector('[data-mk-signature-drawing] path')!.getAttribute('d')).toContain(' Q ');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(events).toEqual([expect.objectContaining({ reason: 'draw', isEmpty: false, canUndo: true })]);
    expect(JSON.parse(root.querySelector<HTMLInputElement>('input[type="hidden"]')!.value)).toEqual(instance.data);
  });

  test('undone and cleared ink leaves through an aria-hidden overlay while the value changes at once', () => {
    media.reduced = false;
    const { root, surface, instance } = mount();
    draw(surface); draw(surface, 20);
    const ghost = root.querySelector('[data-mk-signature-ghost]')!;
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
    instance.undo();
    expect(instance.data.strokes).toHaveLength(1);
    expect(root.querySelectorAll('[data-mk-signature-drawing] path')).toHaveLength(1);
    expect(ghost.querySelectorAll('path')).toHaveLength(1);
    instance.clear();
    expect(instance.isEmpty).toBe(true);
    expect(ghost.querySelectorAll('path')).toHaveLength(2);
    instance.destroy();
  });
  test('reduced motion removes ink without an overlay', () => {
    const { root, surface, instance } = mount();
    draw(surface); instance.undo();
    expect(root.querySelector('[data-mk-signature-ghost] path')).toBeNull();
  });
  test('undo, redo, clear and a new branch retain the expected history', () => {
    const { root, surface, instance } = mount();
    draw(surface); draw(surface, 10);
    root.querySelector<HTMLButtonElement>('[data-mk-signature-action="undo"]')!.click();
    expect(instance.data.strokes).toHaveLength(1);
    expect(instance.canRedo).toBe(true);
    instance.redo();
    expect(instance.data.strokes).toHaveLength(2);
    instance.clear();
    expect(instance.isEmpty).toBe(true);
    instance.undo();
    expect(instance.data.strokes).toHaveLength(2);
    instance.undo(); draw(surface, 20);
    expect(instance.canRedo).toBe(false);
    expect(instance.data.strokes).toHaveLength(2);
  });

  test('cancellation, capture loss and disabled/readOnly modes discard in-flight ink', () => {
    const { root, surface, instance } = mount({ name: 'firma' });
    pointer(surface, 'pointerdown', 50, 60);
    pointer(surface, 'lostpointercapture', 50, 60);
    expect(root.querySelector('[data-mk-signature-drawing] path')).toBeNull();
    pointer(surface, 'pointerdown', 50, 60);
    instance.setReadOnly(true);
    pointer(window, 'pointerup', 100, 100);
    draw(surface);
    expect(instance.isEmpty).toBe(true);
    instance.setReadOnly(false); draw(surface);
    instance.setDisabled(true); draw(surface);
    expect(instance.data.strokes).toHaveLength(1);
    expect([...root.querySelectorAll<HTMLButtonElement>('button')].every((button) => button.disabled)).toBe(true);
    expect(root.querySelector<HTMLInputElement>('input')!.disabled).toBe(true);
    instance.setDisabled(false);
    pointer(surface, 'pointerdown', 50, 60);
    pointer(window, 'pointercancel', 100, 100);
    expect(instance.data.strokes).toHaveLength(1);
  });

  test('validates imports atomically and deeply isolates imported, exported, callback and event data', () => {
    const original = sample();
    const { root, instance } = mount({ data: original, onChange: (data, detail) => { data.strokes.length = 0; detail.data.strokes.length = 0; } });
    original.strokes[0]!.points[0]!.x = 0.9;
    const exported = instance.exportData();
    exported.strokes[0]!.points[0]!.x = 0.8;
    expect(instance.data.strokes[0]!.points[0]!.x).toBe(0.1);
    const invalid = [null, {}, { ...sample(), version: 2 }, { ...sample(), strokes: [{ ...sample().strokes[0], color: 'url(https://example.com)' }] }, { ...sample(), strokes: [{ ...sample().strokes[0], points: [{ x: Infinity, y: 0 }] }] }, { ...sample(), strokes: [{ ...sample().strokes[0], width: -1 }] }, { ...sample(), strokes: [{ ...sample().strokes[0], points: [] }] }];
    for (const value of invalid) expect(instance.importData(value)).toBe(false);
    expect(instance.data).toEqual(sample());
    const events: SignatureData[] = [];
    root.addEventListener('mk:change', (event) => events.push((event as CustomEvent).detail.data));
    const next = sample(); next.strokes[0]!.color = '#ff0000';
    expect(instance.importData(next)).toBe(true);
    expect(events[0]!.strokes).toHaveLength(1);
    events[0]!.strokes[0]!.points[0]!.x = 1;
    expect(instance.data.strokes[0]!.points[0]!.x).toBe(0.1);
    expect(instance.canUndo).toBe(false);
  });

  test('resize retains normalized geometry and SVG exports exclude interface decorations', () => {
    const { root, surface, instance } = mount({ data: sample() });
    window.dispatchEvent(new Event('resize'));
    expect(root.querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 400 200');
    box(surface, 800, 300); window.dispatchEvent(new Event('resize'));
    expect(instance.data).toEqual(sample());
    const output = new DOMParser().parseFromString(instance.exportSVG({ width: 200, height: 100, background: '#ffffff' }), 'image/svg+xml');
    expect(output.documentElement.getAttribute('width')).toBe('200');
    expect(output.querySelector('path')!.getAttribute('d')).toMatch(/^M 20 20/);
    expect(output.querySelector('rect')!.getAttribute('fill')).toBe('#ffffff');
    expect(output.querySelector('text')).toBeNull();
    expect(output.querySelector('parsererror')).toBeNull();
  });

  test('without canvas PNG export reports unavailable; destroy restores authored nodes and removes listeners/captures', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<span>Original</span>';
    root.setAttribute('style', 'color: red'); root.setAttribute('data-mk-empty', 'original');
    document.body.append(root);
    const child = root.firstChild;
    const before = root.outerHTML;
    const onChange = vi.fn();
    const instance = createSignaturePad(root, { onChange });
    const surface = root.querySelector<HTMLElement>('[data-mk-signature-surface]')!;
    box(surface); surface.releasePointerCapture = vi.fn();
    pointer(surface, 'pointerdown', 50, 60);
    expect(await instance.exportPNG()).toBeNull();
    instance.destroy(); instance.destroy();
    expect(root.outerHTML).toBe(before);
    expect(root.firstChild).toBe(child);
    expect(surface.releasePointerCapture).toHaveBeenCalledWith(1);
    pointer(window, 'pointerup', 150, 100);
    draw(surface);
    expect(onChange).not.toHaveBeenCalled();
    expect(instance.importData(sample())).toBe(false);
  });

  test('PNG rasterization uses an embedded SVG, requested scale, and resolves pending work on destroy', async () => {
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback) {
      expect([this.width, this.height]).toEqual([600, 300]);
      callback(new Blob(['png'], { type: 'image/png' }));
    });
    const images: Array<{ onload: (() => void) | null; onerror: (() => void) | null; src: string }> = [];
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      src = '';
      constructor() { images.push(this); }
    });
    const { instance } = mount({ data: sample() });
    const pending = instance.exportPNG({ width: 200, height: 100, scale: 3 });
    expect(images[0]!.src).toMatch(/^data:image\/svg\+xml/);
    images[0]!.onload!();
    expect((await pending)?.type).toBe('image/png');
    expect(toBlob).toHaveBeenCalledOnce();
    const interrupted = instance.exportPNG();
    instance.destroy();
    expect(await interrupted).toBeNull();
    expect(images[1]!.src).toBe('');
  });
});

describe('SignaturePad React and element', () => {
  test('runtime children and HTML cannot replace the drawing surface during a React update', () => {
    const ref = { current: null as SignaturePadInstance | null };
    const view = render(<SignaturePad {...({ children: 'Caption' } as unknown as import('../../src/components/signature-pad/react').SignaturePadProps)} defaultValue={sample()} instanceRef={ref} />);
    const surface = view.container.querySelector('[data-mk-signature-surface]');
    view.rerender(<SignaturePad {...({ dangerouslySetInnerHTML: { __html: '<p>Other caption</p>' } } as unknown as import('../../src/components/signature-pad/react').SignaturePadProps)} instanceRef={ref} />);
    expect(view.container.querySelector('[data-mk-signature-surface]')).toBe(surface);
    expect(ref.current!.data).toEqual(sample());
    expect(view.container.textContent).not.toContain('Other caption');
  });

  test('controlled prop updates do not emit changes and rejected edits restore the value', () => {
    const ref = { current: null as SignaturePadInstance | null };
    const onChange = vi.fn();
    const view = render(<SignaturePad value={sample()} instanceRef={ref} onChange={onChange} />);
    const next = sample(); next.strokes[0]!.color = '#ff0000';
    view.rerender(<SignaturePad value={next} instanceRef={ref} onChange={onChange} />);
    expect(ref.current!.data).toEqual(next);
    expect(onChange).not.toHaveBeenCalled();
    const surface = view.container.querySelector<HTMLElement>('[data-mk-signature-surface]')!;
    box(surface);
    act(() => draw(surface));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ref.current!.data).toEqual(next);
    view.unmount();
    expect(ref.current).toBeNull();
  });

  test('accepted controlled edits keep undo history and disabled toggles preserve data', () => {
    function Controlled() {
      const [value, setValue] = useState<SignatureData>({ version: 1, strokes: [] });
      const ref = useRef<SignaturePadInstance | null>(null);
      return <SignaturePad value={value} onChange={setValue} instanceRef={ref} />;
    }
    const view = render(<Controlled />);
    const surface = view.container.querySelector<HTMLElement>('[data-mk-signature-surface]')!;
    box(surface);
    act(() => draw(surface));
    const undo = view.getByRole('button', { name: 'Deshacer' }) as HTMLButtonElement;
    expect(undo.disabled).toBe(false);
    fireEvent.click(undo);
    expect(view.container.querySelector('[data-mk-signature-drawing] path')).toBeNull();
    expect((view.getByRole('button', { name: 'Rehacer' }) as HTMLButtonElement).disabled).toBe(false);
  });

  test('uncontrolled data survives React option changes and element attribute updates/reconnect', () => {
    const ref = { current: null as SignaturePadInstance | null };
    const view = render(<SignaturePad defaultValue={sample()} instanceRef={ref} />);
    view.rerender(<SignaturePad label="Nueva firma" disabled instanceRef={ref} />);
    expect(ref.current!.data).toEqual(sample());
    defineSignaturePad(); defineSignaturePad();
    const element = document.createElement('mk-signature-pad') as MkSignaturePadElement;
    element.setAttribute('data', JSON.stringify(sample())); document.body.append(element);
    element.setAttribute('disabled', ''); element.setAttribute('label', 'Firma de entrega');
    expect(element.exportData()).toEqual(sample());
    element.remove(); document.body.append(element);
    expect(element.exportData()).toEqual(sample());
    element.setAttribute('data', '{bad');
    expect(element.exportData()).toEqual(sample());
    element.remove();
  });
});
