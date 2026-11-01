import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { matchScore } from '../../src/components/command-search/match';
import { createCommandSearch, type CommandItem } from '../../src/components/command-search/engine';
import { CommandSearch } from '../../src/components/command-search/react';
import { createImagePreview } from '../../src/components/image-preview/engine';
import { ImagePreview } from '../../src/components/image-preview/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const ITEMS: CommandItem[] = [
  { id: 'charts', label: 'Charts', group: 'Páginas', href: '#charts' },
  { id: 'chart', label: 'Chart', group: 'Componentes' },
  { id: 'calendar', label: 'Calendario', group: 'Componentes', keywords: ['fechas'] },
  { id: 'xss', label: '<img src=x onerror=alert(1)>', group: 'Componentes' },
];

describe('match', () => {
  test('substrings beat scattered letters; accents and case are ignored; ranges point at the text', () => {
    expect(matchScore('chart', 'Charts')!.ranges).toEqual([[0, 5]]);
    expect(matchScore('cal', 'Calendario')!.score).toBeGreaterThan(matchScore('cal', 'Componentes al día')?.score ?? 0);
    expect(matchScore('fecha', 'Fécha')!.ranges).toEqual([[0, 5]]);
    expect(matchScore('cld', 'Calendario')!.ranges.length).toBeGreaterThan(1);
    expect(matchScore('zzz', 'Charts')).toBeNull();
  });
});

describe('command search', () => {
  test('grows out of the clicked trigger: mk:open names it, focus comes back to it', () => {
    const root = mount('<div><button data-mk-command-open>Buscar</button></div>').firstElementChild as HTMLElement;
    const trigger = root.querySelector('button')!;
    const origins: unknown[] = [];
    root.addEventListener('mk:open', (event) => origins.push((event as CustomEvent).detail.origin));
    const search = createCommandSearch(root, { items: ITEMS });
    trigger.focus();
    trigger.click();
    expect(search.isOpen).toBe(true);
    expect(origins).toEqual([trigger]);
    root.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(search.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    search.destroy();
  });

  test('Ctrl+K grows out of the trigger only when it is on screen; open(null) has no origin', () => {
    const root = mount('<div><button data-mk-command-open>Buscar</button></div>').firstElementChild as HTMLElement;
    const trigger = root.querySelector('button')!;
    const origins: unknown[] = [];
    root.addEventListener('mk:open', (event) => origins.push((event as CustomEvent).detail.origin));
    const search = createCommandSearch(root, { items: ITEMS });
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    search.close();
    trigger.getBoundingClientRect = () => ({ left: 10, top: 10, right: 110, bottom: 42, width: 100, height: 32, x: 10, y: 10, toJSON: () => ({}) }) as DOMRect;
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    search.close();
    search.open(null);
    expect(origins).toEqual([null, trigger, null]);
    search.destroy();
  });

  test('⌘K opens, typing filters with marked letters as text, arrows move the active option, Enter selects and returns focus', () => {
    const root = mount('<div><button data-mk-command-open>Buscar</button></div>').firstElementChild as HTMLElement;
    const select = vi.fn();
    const search = createCommandSearch(root, { items: ITEMS, onSelect: select });
    const trigger = root.querySelector('button')!;
    trigger.focus();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(search.isOpen).toBe(true);
    const input = root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    expect(document.activeElement).toBe(input);
    expect(root.querySelectorAll('[role="option"]').length).toBe(4);
    expect(root.querySelector('img')).toBeNull();
    input.value = 'chart';
    fireEvent.input(input);
    const options = [...root.querySelectorAll('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual(['→Charts', '→Chart']);
    expect(root.querySelector('mark')!.textContent).toBe('Chart');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]!.id);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[1]!.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith(ITEMS[1]);
    expect(search.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    search.destroy();
    expect(root.querySelector('dialog')).toBeNull();
  });

  test('keywords match, the empty state shows, Escape closes, a cancelled select does not navigate', () => {
    const root = mount('<div><button data-mk-command-open>Buscar</button></div>').firstElementChild as HTMLElement;
    const search = createCommandSearch(root, { items: ITEMS });
    root.querySelector('button')!.click();
    const input = root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    input.value = 'fechas';
    fireEvent.input(input);
    expect(root.querySelector('[role="option"]')!.textContent).toContain('Calendario');
    input.value = 'qqqq';
    fireEvent.input(input);
    expect(root.querySelector<HTMLElement>('[data-mk-command-empty]')!.hidden).toBe(false);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Sin resultados');
    root.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(search.isOpen).toBe(false);
    search.open();
    root.addEventListener('mk:select', (event) => event.preventDefault(), { once: true });
    const before = location.href;
    fireEvent.keyDown(root.querySelector('[role="combobox"]')!, { key: 'Enter' });
    expect(location.href).toBe(before);
    search.destroy();
  });

  test('React updates items while open', () => {
    const view = render(<CommandSearch items={ITEMS.slice(0, 1)} />);
    act(() => view.getByRole('button').click());
    expect(view.baseElement.querySelectorAll('[role="option"]').length).toBe(1);
    view.rerender(<CommandSearch items={ITEMS.slice(0, 3)} />);
    expect(view.baseElement.querySelectorAll('[role="option"]').length).toBe(3);
    view.unmount();
  });
});

describe('image preview', () => {
  const gallery = () =>
    mount(
      '<div><button data-mk-image data-mk-src="/a-big.jpg" data-mk-caption="Uno"><img src="/a.jpg" alt="A"></button><button data-mk-image data-mk-src="/b-big.jpg"><img src="/b.jpg" alt="B"></button><img data-mk-image src="/c.jpg" alt="C"></div>',
    ).firstElementChild as HTMLElement;

  test('opens from a thumbnail, moves with arrows and buttons (looping), closes back to the thumbnail', () => {
    const root = gallery();
    const preview = createImagePreview(root);
    const thumbs = root.querySelectorAll<HTMLElement>('[data-mk-image]');
    expect(thumbs[2]!.getAttribute('tabindex')).toBe('0');
    thumbs[0]!.click();
    expect(preview.isOpen).toBe(true);
    const image = root.querySelector<HTMLImageElement>('[data-mk-lightbox="image"]')!;
    expect(image.getAttribute('src')).toBe('/a-big.jpg');
    expect(root.querySelector('[data-mk-lightbox="caption"]')!.textContent).toBe('Uno');
    expect(root.querySelector('[data-mk-lightbox="count"]')!.textContent).toBe('1 / 3');
    const dialog = root.querySelector('dialog')!;
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(preview.index).toBe(2);
    expect(image.getAttribute('src')).toBe('/c.jpg');
    root.querySelector<HTMLButtonElement>('[data-mk-lightbox="next"]')!.click();
    expect(preview.index).toBe(0);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(preview.isOpen).toBe(false);
    expect(document.activeElement).toBe(thumbs[0]);
    preview.destroy();
    expect(root.querySelector('dialog')).toBeNull();
    expect(thumbs[2]!.hasAttribute('tabindex')).toBe(false);
  });

  test('a strip of thumbnails marks the current picture and jumps to another', () => {
    const root = gallery();
    const preview = createImagePreview(root);
    root.querySelectorAll<HTMLElement>('[data-mk-image]')[0]!.click();
    const thumbs = [...root.querySelectorAll<HTMLButtonElement>('[data-mk-lightbox-thumb]')];
    expect(thumbs.length).toBe(3);
    expect(thumbs.map((thumb) => thumb.getAttribute('aria-current'))).toEqual(['true', null, null]);
    expect(thumbs[1]!.getAttribute('aria-label')).toBe('Imagen 2 de 3');
    expect(thumbs[0]!.querySelector('img')!.getAttribute('src')).toBe('/a.jpg');
    thumbs[2]!.click();
    expect(preview.index).toBe(2);
    expect(thumbs.map((thumb) => thumb.getAttribute('aria-current'))).toEqual([null, null, 'true']);
    // One picture: no strip.
    preview.destroy();
    const single = mount('<div><img data-mk-image src="/solo.jpg" alt="S"></div>').firstElementChild as HTMLElement;
    const alone = createImagePreview(single);
    single.querySelector<HTMLElement>('[data-mk-image]')!.click();
    expect(single.querySelector<HTMLElement>('[data-mk-lightbox="strip"]')!.hidden).toBe(true);
    alone.destroy();
  });

  test('with motion, the old picture leaves as a copy while the new one comes in', async () => {
    media.reduced = false;
    const { gsap } = await import('../../src/core/gsap');
    const root = gallery();
    const preview = createImagePreview(root);
    root.querySelectorAll<HTMLElement>('[data-mk-image]')[0]!.click();
    for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
    preview.next();
    const ghost = root.querySelector<HTMLImageElement>('[data-mk-lightbox="ghost"]')!;
    expect(ghost.getAttribute('src')).toBe('/a-big.jpg');
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('[data-mk-lightbox="image"]')!.getAttribute('src')).toBe('/b-big.jpg');
    for (const tween of gsap.globalTimeline.getChildren(true, true, true)) tween.progress(1);
    expect(root.querySelector('[data-mk-lightbox="ghost"]')).toBeNull();
    preview.destroy();
  });

  test('Enter on a non-button thumbnail opens it; React renders thumbnails that open', () => {
    const root = gallery();
    const preview = createImagePreview(root);
    fireEvent.keyDown(root.querySelectorAll('[data-mk-image]')[2]!, { key: 'Enter' });
    expect(preview.index).toBe(2);
    preview.destroy();
    const view = render(<ImagePreview images={[{ src: '/x.jpg', alt: 'X' }, { src: '/y.jpg', alt: 'Y', caption: 'Ye' }]} />);
    act(() => view.container.querySelectorAll<HTMLButtonElement>('[data-mk-image]')[1]!.click());
    expect(view.container.querySelector('[data-mk-lightbox="image"]')!.getAttribute('src')).toBe('/y.jpg');
    view.unmount();
  });
});
