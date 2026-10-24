import { afterEach, describe, expect, test, vi } from 'vitest';
import { createActionButton } from '../src/recipes/action-button/create-action-button';
import { createFilmHero } from '../src/recipes/film-hero/create-film-hero';
import { createTrailer } from '../src/components/trailer/engine';
import { media } from './setup';
import { mount } from './helpers';

afterEach(() => { document.body.innerHTML = ''; media.reduced = false; vi.restoreAllMocks(); });

describe('action-button', () => {
  test('keeps one accessible label and restores the original label nodes on teardown', () => {
    const root = mount('<button class="mk-action-button"><span data-mk-action-label>Watch <em>trailer</em></span></button>').firstElementChild as HTMLButtonElement;
    const emphasis = root.querySelector('em');
    const original = root.outerHTML;
    const button = createActionButton(root, { variant: 'film' });
    expect(root.querySelector('.mk-action-button__copy')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.mk-action-button__copy')?.textContent).toBe('Watch trailer');
    expect(root.querySelector('.mk-action-button__line')?.textContent).toBe('Watch trailer');
    button.destroy(); button.destroy();
    expect(root.outerHTML).toBe(original);
    expect(root.querySelector('em')).toBe(emphasis);
  });
  test('toggle skips disabled controls and removes listeners and generated state', () => {
    const root = mount('<button aria-label="Guardar">✳</button>').firstElementChild as HTMLButtonElement;
    const change = vi.fn();
    const button = createActionButton(root, { variant: 'icon', toggle: true, onPressedChange: change });
    root.click();
    expect(button.pressed).toBe(true);
    expect(root.getAttribute('aria-pressed')).toBe('true');
    root.disabled = true;
    root.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(change).toHaveBeenCalledTimes(1);
    root.disabled = false;
    button.destroy();
    root.click();
    expect(change).toHaveBeenCalledTimes(1);
    expect(root.hasAttribute('aria-pressed')).toBe(false);
  });
});

describe('film-hero', () => {
  test('uses the nested scroller geometry and restores authored styles', () => {
    const host = mount('<div data-mk-scroll-root><section style="color:red"><span data-mk-film-line>Original</span></section></div>');
    const scroller = host.firstElementChild as HTMLElement;
    const root = scroller.firstElementChild as HTMLElement;
    vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue({ top: 100, height: 500 } as DOMRect);
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ top: -100, height: 400 } as DOMRect);
    const original = root.outerHTML;
    const hero = createFilmHero(root, { parallax: .2, scale: 1.1 });
    expect(root.style.getPropertyValue('--mk-film-shift')).toBe('40.00px');
    expect(Number(root.style.getPropertyValue('--mk-film-scale'))).toBeCloseTo(1.05);
    hero.destroy(); hero.destroy();
    expect(root.outerHTML).toBe(original);
  });
  test('reduced motion leaves content visible without parallax or generated inline styles', () => {
    media.reduced = true;
    const root = mount('<section><span data-mk-film-line>Visible title</span></section>').firstElementChild as HTMLElement;
    const hero = createFilmHero(root);
    hero.replay(); hero.refresh();
    expect(root.style.getPropertyValue('--mk-film-shift')).toBe('');
    expect(root.querySelector('span')!.hasAttribute('style')).toBe(false);
    hero.destroy();
  });
});

function trailerFixture() {
  media.reduced = true;
  const host = mount('<button data-mk-open="movie">Abrir</button><dialog id="movie"><h2 data-mk-part="title">Trailer</h2><button data-mk-part="close">Cerrar</button><video controls></video><button data-mk-trailer-play>Play</button><button data-mk-trailer-mute>Sound</button><button data-mk-trailer-fullscreen>Expand</button><input type="range" data-mk-trailer-seek><input type="range" data-mk-trailer-volume><output data-mk-trailer-time>Original</output><p data-mk-trailer-status></p></dialog>');
  const root = host.querySelector('dialog')!;
  const video = root.querySelector('video')!;
  let paused = true;
  vi.spyOn(video, 'paused', 'get').mockImplementation(() => paused);
  vi.spyOn(video, 'duration', 'get').mockReturnValue(120);
  vi.spyOn(video, 'pause').mockImplementation(() => { paused = true; video.dispatchEvent(new Event('pause')); });
  vi.spyOn(video, 'play').mockImplementation(async () => { paused = false; video.dispatchEvent(new Event('play')); });
  const original = root.outerHTML;
  const instance = createTrailer(root);
  return { host, root, video, instance, original, opener: host.querySelector('button')! };
}

describe('trailer', () => {
  test('native trigger opens a named modal, closing pauses and restores focus; teardown restores native controls', async () => {
    const { root, video, instance, opener, original } = trailerFixture();
    opener.click();
    expect(instance.isOpen).toBe(true);
    expect(root.open).toBe(true);
    expect(root.getAttribute('aria-labelledby')).toBe(root.querySelector('h2')!.id);
    expect(video.controls).toBe(false);
    expect(await instance.play()).toBe(true);
    expect(root.querySelector('[data-mk-trailer-play]')?.getAttribute('aria-label')).toBe('Pausar');
    root.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(instance.isOpen).toBe(false);
    expect(video.pause).toHaveBeenCalled();
    expect(document.activeElement).toBe(opener);
    instance.destroy(); instance.destroy();
    expect(video.controls).toBe(true);
    expect(root.outerHTML).toBe(original);
  });
  test('clamps seeking and volume, ignores NaN and retains slider keyboard behavior', () => {
    const { root, video, instance } = trailerFixture();
    instance.open();
    instance.seek(200);
    expect(video.currentTime).toBe(120);
    instance.seek(-10);
    expect(video.currentTime).toBe(0);
    instance.seek(NaN);
    expect(video.currentTime).toBe(0);
    instance.setVolume(2);
    expect(video.volume).toBe(1);
    instance.setVolume(-2);
    expect(video.volume).toBe(0);
    expect(video.muted).toBe(true);
    const slider = root.querySelector('input')!;
    const key = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    slider.dispatchEvent(key);
    expect(key.defaultPrevented).toBe(false);
    instance.destroy();
  });
  test('reports rejected playback and stops a pending play after destroy', async () => {
    const { root, video, instance } = trailerFixture();
    vi.mocked(video.play).mockRejectedValueOnce(new Error('No media'));
    expect(await instance.play()).toBe(false);
    expect(root.querySelector('[role="status"]')!.textContent).toContain('No se pudo');
    let finish!: () => void;
    vi.mocked(video.play).mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
    const pending = instance.play();
    instance.destroy();
    finish();
    expect(await pending).toBe(false);
    expect(video.pause).toHaveBeenCalled();
  });
  test('missing roots and server-side null entry points are inert', async () => {
    createActionButton(null).destroy();
    createFilmHero(null).refresh();
    const trailer = createTrailer(null);
    expect(await trailer.play()).toBe(false);
    trailer.open(); trailer.destroy();
  });
  test('fullscreen targets media rather than the forbidden dialog and exits on close', async () => {
    const { root, video, instance } = trailerFixture();
    let current: Element | null = null;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => current });
    const request = vi.fn(async () => { current = video; });
    const exit = vi.fn(async () => { current = null; });
    Object.defineProperty(video, 'requestFullscreen', { configurable: true, value: request });
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exit });
    instance.open();
    root.querySelector<HTMLButtonElement>('[data-mk-trailer-fullscreen]')!.click();
    await Promise.resolve();
    expect(request).toHaveBeenCalledTimes(1);
    expect(current).toBe(video);
    instance.close();
    expect(exit).toHaveBeenCalledTimes(1);
    expect(current).toBe(null);
    instance.destroy();
    Reflect.deleteProperty(document, 'fullscreenElement');
    Reflect.deleteProperty(document, 'exitFullscreen');
  });
  test('an obsolete play promise cannot pause a newer playback intent', async () => {
    const { video, instance } = trailerFixture();
    let first!: () => void;
    let second!: () => void;
    vi.mocked(video.play)
      .mockImplementationOnce(() => new Promise<void>(resolve => { first = resolve; }))
      .mockImplementationOnce(() => new Promise<void>(resolve => { second = resolve; }));
    const old = instance.play();
    const latest = instance.play();
    second();
    expect(await latest).toBe(true);
    first();
    expect(await old).toBe(false);
    expect(video.pause).not.toHaveBeenCalled();
    instance.destroy();
  });
});
