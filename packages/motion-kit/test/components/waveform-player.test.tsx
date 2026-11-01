import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { createWaveformPlayer, type WaveformPlayerInstance } from '../../src/components/waveform-player/engine';
import { WaveformPlayer, type WaveformPlayerProps } from '../../src/components/waveform-player/react';
import { defineWaveformPlayer } from '../../src/components/waveform-player/element';
import { media } from '../setup';

let paused: WeakMap<HTMLMediaElement, boolean>;
beforeEach(() => {
  media.reduced = true;
  paused = new WeakMap();
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) { return paused.get(this) ?? true; });
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(function (this: HTMLMediaElement) { this.currentTime = 0; });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    paused.set(this, false);
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    const was = paused.get(this) === false;
    paused.set(this, true);
    if (was) this.dispatchEvent(new Event('pause'));
  });
});
afterEach(() => { cleanup(); document.body.replaceChildren(); vi.restoreAllMocks(); media.reduced = false; });
function fixture(options: Parameters<typeof createWaveformPlayer>[1] = {}) {
  const root = document.createElement('div');
  document.body.append(root);
  const player = createWaveformPlayer(root, { src: '/test.wav', ...options });
  const audio = player.audio!;
  const metadata = (duration = 12) => { Object.defineProperty(audio, 'duration', { value: duration, configurable: true }); audio.dispatchEvent(new Event('loadedmetadata')); };
  return { root, player, audio, metadata, range: root.querySelector<HTMLInputElement>('input')! };
}

describe('waveform player', () => {
  test('loads metadata without autoplay, supplies rounded bar amplitudes and a named native seek input', () => {
    const { root, player, audio, metadata, range } = fixture({ peaks: [-1, 0.5, 4, NaN], label: 'Prueba' });
    expect(audio).toBeInstanceOf(HTMLAudioElement);
    expect(audio.preload).toBe('metadata');
    expect(audio.autoplay).toBe(false);
    expect(audio.play).not.toHaveBeenCalled();
    expect(range.disabled).toBe(true);
    metadata();
    expect(player.state.status).toBe('ready');
    expect(range.type).toBe('range');
    expect(range.getAttribute('aria-label')).toBe('Posición de Prueba');
    expect(range.disabled).toBe(false);
    expect([...root.querySelectorAll<HTMLElement>('[data-mk-wave-bar]')].map(n => n.style.height)).toEqual(['8%', '54%', '100%', '8%']);
    player.destroy();
  });

  test('plays only explicitly, pauses, seeks in seconds and updates the real elapsed display', async () => {
    const onPlay = vi.fn(); const onPause = vi.fn(); const onTimeUpdate = vi.fn();
    const { root, player, audio, metadata, range } = fixture({ onPlay, onPause, onTimeUpdate });
    metadata();
    expect(await player.play()).toBe(true);
    expect(player.state.status).toBe('playing');
    expect(onPlay).toHaveBeenCalledTimes(1);
    range.value = '4.5'; fireEvent.input(range);
    expect(audio.currentTime).toBe(4.5);
    audio.currentTime = 7; audio.dispatchEvent(new Event('timeupdate'));
    expect(root.querySelector('[data-mk-wave-time]')!.textContent).toBe('0:07 / 0:12');
    expect(onTimeUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ currentTime: 7, duration: 12 }));
    player.seek(99); expect(audio.currentTime).toBe(12);
    player.seek(-5); expect(audio.currentTime).toBe(0);
    player.pause(); expect(player.state.status).toBe('paused');
    expect(onPause).toHaveBeenCalledTimes(1);
    player.destroy();
  });

  test('the visible toggle starts and pauses playback, and speed changes the media rate', async () => {
    const { root, player, audio, metadata } = fixture(); metadata();
    root.querySelector<HTMLButtonElement>('[data-mk-wave-toggle]')!.click();
    await Promise.resolve();
    expect(player.state.status).toBe('playing');
    root.querySelector<HTMLButtonElement>('[data-mk-wave-toggle]')!.click();
    expect(player.state.status).toBe('paused');
    root.querySelector<HTMLButtonElement>('[data-mk-wave-rate]')!.click();
    expect(audio.playbackRate).toBe(1.5);
    expect(player.state.playbackRate).toBe(1.5);
    player.destroy();
  });

  test('failed play resolves false with a recoverable error, including synchronous media failures', async () => {
    const onError = vi.fn();
    const { player, root } = fixture({ onError });
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'));
    expect(await player.play()).toBe(false);
    expect(player.state.status).toBe('error');
    expect(root.querySelector('[role="status"]')!.textContent).toContain('No se pudo reproducir');
    expect(onError).toHaveBeenCalledTimes(1);
    vi.mocked(HTMLMediaElement.prototype.play).mockImplementationOnce(() => { throw new Error('Media unavailable'); });
    expect(await player.play()).toBe(false);
    expect(await player.play()).toBe(true);
    expect(player.state.error).toBeNull();
    player.destroy();
  });

  test('same-src updates retain the media, playhead and playback, while a new source resets and pauses', async () => {
    const { player, audio, metadata } = fixture(); metadata(); await player.play(); player.seek(5);
    const loadCount = vi.mocked(audio.load).mock.calls.length;
    player.update({ src: '/test.wav', label: 'Nuevo nombre', peaks: [.2, .8], playbackRates: false });
    expect(player.audio).toBe(audio); expect(audio.currentTime).toBe(5); expect(player.state.status).toBe('playing');
    expect(audio.load).toHaveBeenCalledTimes(loadCount);
    player.update({ src: '/next.wav' });
    expect(player.audio).toBe(audio); expect(audio.getAttribute('src')).toBe('/next.wav');
    expect(player.state).toMatchObject({ currentTime: 0, duration: 0, status: 'loading' });
    expect(audio.paused).toBe(true);
    player.update({ src: undefined }); expect(player.state.status).toBe('idle'); expect(audio.hasAttribute('src')).toBe(false);
    player.destroy();
  });

  test('late pending play results are ignored after pause, source replacement or destroy', async () => {
    for (const cancel of ['pause', 'source', 'destroy']) {
      const { player, root } = fixture();
      let resolve!: () => void;
      vi.mocked(HTMLMediaElement.prototype.play).mockImplementationOnce(() => new Promise<void>(done => { resolve = done; }));
      const result = player.play();
      if (cancel === 'pause') player.pause();
      else if (cancel === 'source') player.update({ src: '/other.wav' });
      else player.destroy();
      const before = player.state;
      resolve(); expect(await result).toBe(false);
      expect(player.state).toEqual(before);
      if (cancel === 'destroy') expect(root.children).toHaveLength(0);
      player.destroy();
    }
  });

  test('ended state replays from zero; errors, nonfinite durations and disabled sources are explicit', async () => {
    const onEnded = vi.fn(); const { player, audio, metadata, range } = fixture({ onEnded }); metadata();
    audio.dispatchEvent(new Event('ended')); expect(player.state.currentTime).toBe(12); expect(onEnded).toHaveBeenCalledTimes(1);
    expect(await player.play()).toBe(true); expect(audio.currentTime).toBe(0);
    player.pause(); metadata(Infinity); expect(range.disabled).toBe(true); player.seek(9); expect(audio.currentTime).toBe(0);
    audio.dispatchEvent(new Event('error')); expect(player.state.status).toBe('error');
    player.update({ disabled: true }); expect(await player.play()).toBe(false);
    player.destroy();
  });

  test('destroy stops playback, cancels listeners, restores authored DOM and is idempotent', async () => {
    const { root, player, audio } = fixture(); const sibling = document.createElement('b'); sibling.textContent = 'Keep'; root.prepend(sibling);
    await player.play(); player.destroy(); player.destroy();
    expect(audio.paused).toBe(true); expect(audio.hasAttribute('src')).toBe(false); expect(player.audio).toBeNull();
    expect(root.innerHTML).toBe('<b>Keep</b>');
    const before = player.state; audio.currentTime = 9; audio.dispatchEvent(new Event('timeupdate')); expect(player.state).toEqual(before);
    expect(await player.play()).toBe(false);
    expect(await createWaveformPlayer(null).play()).toBe(false);
  });

  test('React updates all props and callbacks without recreating or pausing unchanged audio; refs clear on unmount', async () => {
    const first = vi.fn(); const next = vi.fn(); const instanceRef = createRef<WaveformPlayerInstance | null>();
    const { container, rerender, unmount } = render(<WaveformPlayer src="/test.wav" label="Primero" peaks={[.2]} onTimeUpdate={first} instanceRef={instanceRef} />);
    const audio = instanceRef.current!.audio!;
    Object.defineProperty(audio, 'duration', { value: 20, configurable: true }); fireEvent(audio, new Event('loadedmetadata'));
    await act(async () => { await instanceRef.current!.play(); });
    act(() => instanceRef.current!.seek(6));
    rerender(<WaveformPlayer src="/test.wav" label="Segundo" peaks={[.2, .7]} playbackRates={false} onTimeUpdate={next} instanceRef={instanceRef} />);
    expect(instanceRef.current!.audio).toBe(audio); expect(instanceRef.current!.state.status).toBe('playing'); expect(audio.currentTime).toBe(6);
    expect(container.querySelector('input')!.getAttribute('aria-label')).toBe('Posición de Segundo');
    expect(container.querySelector<HTMLButtonElement>('[data-mk-wave-rate]')!.hidden).toBe(true);
    act(() => { audio.currentTime = 8; audio.dispatchEvent(new Event('timeupdate')); });
    expect(next).toHaveBeenLastCalledWith(expect.objectContaining({ currentTime: 8 })); expect(first).toHaveBeenCalledTimes(1);
    rerender(<WaveformPlayer src="/new.wav" disabled instanceRef={instanceRef} />); expect(audio.getAttribute('src')).toBe('/new.wav');
    expect(container.querySelector<HTMLButtonElement>('[data-mk-wave-toggle]')!.disabled).toBe(true);
    unmount(); expect(instanceRef.current).toBeNull(); expect(audio.paused).toBe(true);
  });

  test('React rejects descendant props in its public type and filters runtime children/HTML without detaching a playing audio', async () => {
    expectTypeOf<'children' extends keyof WaveformPlayerProps ? true : false>().toEqualTypeOf<false>();
    expectTypeOf<'dangerouslySetInnerHTML' extends keyof WaveformPlayerProps ? true : false>().toEqualTypeOf<false>();
    const instanceRef = createRef<WaveformPlayerInstance | null>();
    // JS consumers can pass values outside the TS contract; neither may reach React's owned root.
    const view = render(<WaveformPlayer {...({ children: 'First caption' } as unknown as WaveformPlayerProps)} src="/test.wav" instanceRef={instanceRef} />);
    const audio = instanceRef.current!.audio!;
    Object.defineProperty(audio, 'duration', { value: 12, configurable: true }); audio.dispatchEvent(new Event('loadedmetadata'));
    await act(async () => { await instanceRef.current!.play(); });
    act(() => instanceRef.current!.seek(4));
    const toggle = view.container.querySelector('[data-mk-wave-toggle]');
    const unsupportedProps = [
      { children: 'Changed caption' },
      { dangerouslySetInnerHTML: { __html: '<p data-injected>First HTML</p>' } },
      { dangerouslySetInnerHTML: { __html: '<p data-injected>Changed HTML</p>' } },
      { children: 'Both', dangerouslySetInnerHTML: { __html: '<p data-injected>Both</p>' } },
    ];
    for (const [index, unsupported] of unsupportedProps.entries()) {
      view.rerender(<WaveformPlayer {...(unsupported as unknown as WaveformPlayerProps)} id={`audio-${index}`} src="/test.wav" instanceRef={instanceRef} />);
      expect(view.container.querySelector('audio')).toBe(audio);
      expect(audio.isConnected).toBe(true);
      expect(view.container.querySelector('[data-mk-wave-toggle]')).toBe(toggle);
      expect(view.container.querySelector('[data-injected]')).toBeNull();
      expect(view.container.firstElementChild!.id).toBe(`audio-${index}`);
      expect(instanceRef.current!.state).toMatchObject({ status: 'playing', currentTime: 4 });
    }
    view.unmount(); expect(instanceRef.current).toBeNull(); expect(audio.paused).toBe(true);
  });

  test('custom element attributes update in place and disconnect releases the media', async () => {
    defineWaveformPlayer();
    const element = document.createElement('mk-waveform-player') as import('../../src/components/waveform-player/element').MkWaveformPlayerElement;
    element.setAttribute('src', '/test.wav'); document.body.append(element);
    const audio = element.audio!; await element.play();
    element.setAttribute('label', 'Nueva etiqueta'); expect(element.audio).toBe(audio); expect(element.state!.status).toBe('playing');
    element.removeAttribute('src'); expect(element.state!.status).toBe('idle');
    element.remove(); expect(element.audio).toBeNull(); expect(audio.paused).toBe(true);
  });

  test('custom attribute changes preserve imperative options and removals reset only their own option', async () => {
    defineWaveformPlayer();
    const element = document.createElement('mk-waveform-player') as import('../../src/components/waveform-player/element').MkWaveformPlayerElement;
    document.body.append(element);
    element.update({ src: '/one.wav', peaks: [.1, .8], label: 'Imperativo', playbackRates: false });
    const audio = element.audio!;
    Object.defineProperty(audio, 'duration', { value: 12, configurable: true }); audio.dispatchEvent(new Event('loadedmetadata'));
    await element.play(); element.seek(5);
    const loaded = vi.mocked(audio.load).mock.calls.length;
    element.setAttribute('label', 'New');
    expect(element.audio).toBe(audio); expect(audio.getAttribute('src')).toBe('/one.wav');
    expect(element.querySelectorAll('[data-mk-wave-bar]')).toHaveLength(2);
    expect(element.state).toMatchObject({ status: 'playing', currentTime: 5 });
    expect(audio.load).toHaveBeenCalledTimes(loaded);
    expect(element.querySelector('input')!.getAttribute('aria-label')).toBe('Posición de New');
    expect(element.querySelector<HTMLButtonElement>('[data-mk-wave-rate]')!.hidden).toBe(true);
    element.removeAttribute('label');
    expect(element.querySelector('input')!.getAttribute('aria-label')).toBe('Posición de audio');
    expect(element.state).toMatchObject({ status: 'playing', currentTime: 5 });
    element.setAttribute('disabled', ''); expect(element.state!.status).toBe('paused');
    element.removeAttribute('disabled'); expect(element.querySelector<HTMLButtonElement>('[data-mk-wave-toggle]')!.disabled).toBe(false);
    element.setAttribute('playback-rates', '[1,2]');
    element.removeAttribute('playback-rates');
    element.querySelector<HTMLButtonElement>('[data-mk-wave-rate]')!.click(); expect(audio.playbackRate).toBe(1.5);
    element.setAttribute('peaks', '[0.2,0.4,0.6]');
    expect(element.querySelectorAll('[data-mk-wave-bar]')).toHaveLength(3);
    element.removeAttribute('peaks'); expect(element.querySelectorAll('[data-mk-wave-bar]')).toHaveLength(48);
    expect(audio.getAttribute('src')).toBe('/one.wav');
    element.setAttribute('src', '/two.wav'); expect(element.audio).toBe(audio);
    element.removeAttribute('src'); expect(element.state!.status).toBe('idle'); expect(audio.hasAttribute('src')).toBe(false);
    element.remove();
  });
});
