import { afterEach, describe, expect, test, vi } from 'vitest';
import { gsap } from 'gsap';
import { cleanLoose, mount } from '../helpers';
import { media } from '../setup';
import { createMagnifyDock } from '../../src/components/magnify-dock/engine';
import { defineMagnifyDock } from '../../src/components/magnify-dock/element';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

const dock = () =>
  mount(`<div class="mk-magnify-dock" style="color: red">
    <button data-label="Archivos" data-value="files" title="Archivos"><span class="mk-icon">folder</span></button>
    <button data-label="Fotos" data-open><span class="mk-icon">image</span></button>
    <hr />
    <button data-label="Roto" disabled><span class="mk-icon">block</span></button>
    <a href="#notas" data-label="Notas"><span class="mk-icon">edit_note</span></a>
  </div>`).firstElementChild as HTMLElement;

const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-mk-dock-item]')];
const key = (el: HTMLElement, name: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
const pointer = (type: string, clientX: number, pointerType = 'mouse') => Object.assign(new Event(type, { bubbles: true }), { clientX, clientY: 0, pointerType });

/** Rest geometry: jsdom lays nothing out, so each item gets its 48 px slot (8 px apart). */
const layout = (root: HTMLElement) => {
  [...root.children].forEach((el, i) => {
    Object.defineProperty(el, 'offsetLeft', { configurable: true, value: 8 + i * 56 });
    Object.defineProperty(el, 'offsetTop', { configurable: true, value: 8 });
    Object.defineProperty(el, 'offsetWidth', { configurable: true, value: 48 });
    Object.defineProperty(el, 'offsetHeight', { configurable: true, value: 48 });
  });
};

describe('magnify-dock', () => {
  for (const reduced of [false, true]) {
    test(`a toolbar of tiles; destroy() leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const root = dock();
      const before = root.outerHTML;
      const instance = createMagnifyDock(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      expect(root.getAttribute('role')).toBe('toolbar');
      expect(root.getAttribute('aria-orientation')).toBe('horizontal');
      expect(root.getAttribute('aria-label')).toBe('Dock');
      expect(root.querySelector('[data-mk-dock-panel]')).not.toBeNull();
      expect(root.querySelectorAll('[data-mk-dock-tile]')).toHaveLength(4);
      expect(root.querySelector('hr')!.getAttribute('aria-orientation')).toBe('vertical');
      items(root)[0]!.click();
      instance.destroy();
      instance.destroy();
      expect(cleanLoose(root.outerHTML)).toBe(cleanLoose(before));
    });
  }

  test('without items it warns and stays inert', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const root = mount('<div class="mk-magnify-dock"></div>').firstElementChild as HTMLElement;
    const before = root.outerHTML;
    const instance = createMagnifyDock(root);
    expect(instance.open).toEqual([]);
    expect(root.outerHTML).toBe(before);
    warn.mockRestore();
  });

  test('items build buttons, links and separators, and destroy() removes them', () => {
    const root = mount('<div class="mk-magnify-dock"></div>').firstElementChild as HTMLElement;
    const instance = createMagnifyDock(root, {
      items: [
        { label: 'Archivos', icon: 'folder', open: true },
        { label: '', separator: true },
        { label: 'Web', href: '#web' },
      ],
    });
    expect(root.querySelector('button')!.getAttribute('type')).toBe('button');
    expect(root.querySelector('.mk-icon')!.textContent).toBe('folder');
    expect(root.querySelector('[data-mk-dock-separator]')!.getAttribute('role')).toBe('separator');
    expect(root.querySelector('a')!.querySelector('[data-mk-dock-initial]')!.textContent).toBe('W');
    expect(instance.open).toEqual(['Archivos']);
    instance.destroy();
    expect(root.children).toHaveLength(0);
  });

  test('a closed item launches once; activating it again does not launch', () => {
    media.reduced = true;
    const root = dock();
    const onSelect = vi.fn();
    const seen: unknown[] = [];
    root.addEventListener('mk:select', (event) => seen.push((event as CustomEvent).detail));
    const instance = createMagnifyDock(root, { onSelect });
    const [files] = items(root);
    files!.click();
    expect(onSelect).toHaveBeenLastCalledWith({ value: 'files', label: 'Archivos', index: 0, launched: true, open: true });
    expect(files!.hasAttribute('data-mk-open')).toBe(true);
    expect(files!.getAttribute('aria-label')).toBe('Archivos, abierta');
    files!.click();
    expect(onSelect).toHaveBeenLastCalledWith({ value: 'files', label: 'Archivos', index: 0, launched: false, open: true });
    expect(seen).toHaveLength(2);
    expect(instance.open).toEqual(['files', 'Fotos']);
    instance.destroy();
  });

  test('setOpen moves the dot and a disabled item never activates', () => {
    media.reduced = true;
    const root = dock();
    const onSelect = vi.fn();
    const instance = createMagnifyDock(root, { onSelect });
    const [, photos, broken] = items(root);
    expect(photos!.hasAttribute('data-mk-open')).toBe(true);
    instance.setOpen('Fotos', false);
    expect(photos!.hasAttribute('data-mk-open')).toBe(false);
    expect(photos!.getAttribute('aria-label')).toBe('Fotos');
    broken!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    instance.launch('Roto');
    expect(onSelect).not.toHaveBeenCalled();
    instance.destroy();
  });

  test('the indicator can be turned off', () => {
    media.reduced = true;
    const root = dock();
    const instance = createMagnifyDock(root, { indicator: false });
    items(root)[0]!.click();
    expect(root.querySelector('[data-mk-open]')).toBeNull();
    expect(instance.open).toEqual(['Fotos']);
    instance.destroy();
  });

  test('arrows, Home and End rove over the enabled items; Space opens a link', () => {
    media.reduced = true;
    const root = dock();
    const instance = createMagnifyDock(root);
    const [files, photos, , notes] = items(root);
    expect(files!.getAttribute('tabindex')).toBe('0');
    files!.focus();
    key(files!, 'ArrowRight');
    expect(document.activeElement).toBe(photos);
    expect(photos!.getAttribute('tabindex')).toBe('0');
    expect(files!.getAttribute('tabindex')).toBe('-1');
    key(photos!, 'ArrowRight');
    expect(document.activeElement).toBe(notes);
    key(notes!, 'ArrowRight');
    expect(document.activeElement).toBe(files);
    key(files!, 'End');
    expect(document.activeElement).toBe(notes);
    const click = vi.fn((event: Event) => event.preventDefault());
    notes!.addEventListener('click', click);
    key(notes!, ' ');
    expect(click).toHaveBeenCalledOnce();
    key(notes!, 'Home');
    expect(document.activeElement).toBe(files);
    instance.destroy();
  });

  test('a vertical dock uses the up and down arrows', () => {
    media.reduced = true;
    const root = dock();
    const instance = createMagnifyDock(root, { position: 'left' });
    expect(root.getAttribute('aria-orientation')).toBe('vertical');
    expect(root.getAttribute('data-mk-position')).toBe('left');
    const [files, photos] = items(root);
    files!.focus();
    key(files!, 'ArrowRight');
    expect(document.activeElement).toBe(files);
    key(files!, 'ArrowDown');
    expect(document.activeElement).toBe(photos);
    instance.destroy();
  });

  test('the pointer magnifies by distance, pushes the neighbours and widens the shelf', () => {
    media.reduced = true;
    const root = mount(`<div class="mk-magnify-dock">
      <button data-label="Uno">1</button>
      <button data-label="Dos">2</button>
      <button data-label="Tres">3</button>
    </div>`).firstElementChild as HTMLElement;
    layout(root);
    const instance = createMagnifyDock(root, { magnification: 2, distance: 100 });
    const [one, two, three] = items(root);
    const panel = root.querySelector<HTMLElement>('[data-mk-dock-panel]')!;
    root.dispatchEvent(pointer('pointermove', 88));
    gsap.ticker.tick();
    expect(two!.style.transform).toContain('scale(2.0000)');
    expect(parseFloat(one!.style.transform.split('scale(')[1]!)).toBeGreaterThan(1);
    expect(parseFloat(one!.style.transform.split('translate(')[1]!)).toBeLessThan(0);
    expect(parseFloat(three!.style.transform.split('translate(')[1]!)).toBeGreaterThan(0);
    expect(parseFloat(panel.style.left)).toBeLessThan(0);
    expect(root.querySelector('[data-mk-dock-label-text]')!.textContent).toBe('Dos');
    expect(root.querySelector<HTMLElement>('[data-mk-dock-label]')!.hidden).toBe(false);
    root.dispatchEvent(pointer('pointerleave', 88));
    gsap.ticker.tick();
    expect(two!.style.transform).toBe('');
    expect(panel.style.left).toBe('');
    instance.destroy();
  });

  test('touch does not magnify', () => {
    media.reduced = true;
    const root = mount(`<div class="mk-magnify-dock"><button data-label="Uno">1</button><button data-label="Dos">2</button></div>`).firstElementChild as HTMLElement;
    layout(root);
    const instance = createMagnifyDock(root);
    root.dispatchEvent(pointer('pointerenter', 32, 'touch'));
    root.dispatchEvent(pointer('pointermove', 32, 'touch'));
    gsap.ticker.tick();
    expect(items(root)[0]!.style.transform).toBe('');
    instance.destroy();
  });

  test('changing an attribute of the element keeps the open items', () => {
    media.reduced = true;
    defineMagnifyDock();
    const host = mount(`<mk-magnify-dock class="mk-magnify-dock" magnification="1.6">
      <button data-label="Uno">1</button>
      <button data-label="Dos">2</button>
    </mk-magnify-dock>`);
    const element = host.firstElementChild as HTMLElement & { open: string[] };
    items(element)[1]!.click();
    expect(element.open).toEqual(['Dos']);
    element.setAttribute('magnification', '2.2');
    expect(element.open).toEqual(['Dos']);
    expect(element.querySelectorAll('[data-mk-dock-panel]')).toHaveLength(1);
  });
});
