import { afterEach, beforeEach, expect, expectTypeOf, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { createRef } from 'react';
import { createVoiceMessageBubble, type VoiceMessageBubbleInstance } from '../../src/components/voice-message-bubble/engine';
import { VoiceMessageBubble, type VoiceMessageBubbleProps } from '../../src/components/voice-message-bubble/react';
import { defineVoiceMessageBubble } from '../../src/components/voice-message-bubble/element';
import { media } from '../setup';

beforeEach(() => {
  media.reduced = true;
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
});
afterEach(() => { cleanup(); document.body.replaceChildren(); vi.restoreAllMocks(); media.reduced = false; });

test('voice message composes one genuine player, seeks, updates metadata, and restores DOM', () => {
  const root = document.createElement('div'); root.innerHTML = '<b>Keep</b>'; document.body.append(root);
  const bubble = createVoiceMessageBubble(root, { src: '/voice.wav', author: 'Ana', timestamp: '10:42', dateTime: '2026-10-31T10:42:00', status: 'delivered', peaks: [.1, .8] });
  const audio = bubble.audio!; expect(root.querySelectorAll('audio')).toHaveLength(1);
  Object.defineProperty(audio, 'duration', { value: 10, configurable: true }); audio.dispatchEvent(new Event('loadedmetadata'));
  bubble.seek(4); expect(audio.currentTime).toBe(4);
  bubble.update({ direction: 'outgoing', author: 'Tú', timestamp: '10:43', status: 'read', dateTime: undefined });
  expect(bubble.audio).toBe(audio); expect(audio.currentTime).toBe(4);
  expect(root.getAttribute('data-mk-direction')).toBe('outgoing');
  expect(root.querySelector('[data-mk-voice-message-author]')!.textContent).toBe('Tú');
  expect(root.querySelector('[data-mk-voice-message-status]')!.textContent).toBe('Leído');
  expect(root.querySelector('time')!.hasAttribute('datetime')).toBe(false);
  expect(root.querySelector('input')!.getAttribute('aria-label')).toContain('Tú');
  bubble.destroy(); bubble.destroy(); expect(root.innerHTML).toBe('<b>Keep</b>'); expect(root.hasAttribute('data-mk-direction')).toBe(false);
});

test('React bubble metadata changes preserve the media and reactive callbacks; unmount clears the ref', () => {
  const instanceRef = createRef<VoiceMessageBubbleInstance | null>(); const onTimeUpdate = vi.fn();
  const { rerender, container, unmount } = render(<VoiceMessageBubble src="/voice.wav" author="Ana" instanceRef={instanceRef} />);
  const audio = instanceRef.current!.audio!;
  rerender(<VoiceMessageBubble src="/voice.wav" author="Luis" direction="outgoing" status="sending" onTimeUpdate={onTimeUpdate} instanceRef={instanceRef} />);
  expect(instanceRef.current!.audio).toBe(audio); expect(container.querySelector('[data-mk-voice-message-author]')!.textContent).toBe('Luis');
  audio.currentTime = 2; audio.dispatchEvent(new Event('timeupdate')); expect(onTimeUpdate).toHaveBeenCalledWith(expect.objectContaining({ currentTime: 2 }));
  unmount(); expect(instanceRef.current).toBeNull(); expect(audio.pause).toHaveBeenCalled();
});

test('custom bubble attributes update author/status and source in place', () => {
  defineVoiceMessageBubble();
  const el = document.createElement('mk-voice-message-bubble') as import('../../src/components/voice-message-bubble/element').MkVoiceMessageBubbleElement;
  el.setAttribute('src', '/one.wav'); el.setAttribute('author', 'Ana'); document.body.append(el);
  const audio = el.audio; el.setAttribute('status', 'read'); el.setAttribute('src', '/two.wav');
  expect(el.audio).toBe(audio); expect(audio!.getAttribute('src')).toBe('/two.wav'); expect(el.querySelector('[data-mk-voice-message-status]')!.textContent).toBe('Leído');
  el.removeAttribute('author'); expect(el.querySelector<HTMLElement>('[data-mk-voice-message-author]')!.hidden).toBe(true);
  el.remove(); expect(el.audio).toBeNull();
});

test('React bubble excludes descendant props and filters runtime children/HTML while retaining playback controls', async () => {
  expectTypeOf<'children' extends keyof VoiceMessageBubbleProps ? true : false>().toEqualTypeOf<false>();
  expectTypeOf<'dangerouslySetInnerHTML' extends keyof VoiceMessageBubbleProps ? true : false>().toEqualTypeOf<false>();
  const instanceRef = createRef<VoiceMessageBubbleInstance | null>();
  const view = render(<VoiceMessageBubble {...({ children: 'First caption' } as unknown as VoiceMessageBubbleProps)} src="/one.wav" instanceRef={instanceRef} />);
  const audio = instanceRef.current!.audio!;
  Object.defineProperty(audio, 'paused', { configurable: true, value: false });
  Object.defineProperty(audio, 'duration', { configurable: true, value: 12 }); audio.dispatchEvent(new Event('loadedmetadata'));
  await act(async () => { await instanceRef.current!.play(); });
  act(() => instanceRef.current!.seek(4));
  const toggle = view.container.querySelector('[data-mk-wave-toggle]');
  for (const unsupported of [
    { children: 'Changed caption' },
    { dangerouslySetInnerHTML: { __html: '<p data-injected>First HTML</p>' } },
    { dangerouslySetInnerHTML: { __html: '<p data-injected>Changed HTML</p>' } },
    { children: 'Both', dangerouslySetInnerHTML: { __html: '<p data-injected>Both</p>' } },
  ]) {
    view.rerender(<VoiceMessageBubble {...(unsupported as unknown as VoiceMessageBubbleProps)} src="/one.wav" author="Ana" instanceRef={instanceRef} />);
    expect(view.container.querySelector('audio')).toBe(audio); expect(audio.isConnected).toBe(true);
    expect(view.container.querySelector('[data-mk-wave-toggle]')).toBe(toggle);
    expect(view.container.querySelector('[data-injected]')).toBeNull();
    expect(instanceRef.current!.state).toMatchObject({ status: 'playing', currentTime: 4 });
    expect(view.container.querySelector('[data-mk-voice-message-author]')!.textContent).toBe('Ana');
  }
  view.unmount(); expect(instanceRef.current).toBeNull(); expect(audio.pause).toHaveBeenCalled();
});

test('bubble attribute changes retain unrelated imperative audio/message values and removals restore single-option defaults', () => {
  defineVoiceMessageBubble();
  const el = document.createElement('mk-voice-message-bubble') as import('../../src/components/voice-message-bubble/element').MkVoiceMessageBubbleElement;
  document.body.append(el);
  el.update({ src: '/one.wav', peaks: [.1, .8], author: 'Ana', timestamp: '10:42', dateTime: '2026-10-31T10:42:00', status: 'read', direction: 'outgoing', playbackRates: false });
  const audio = el.audio!;
  const loaded = vi.mocked(audio.load).mock.calls.length;
  const expectSource = () => {
    expect(el.audio).toBe(audio); expect(audio.getAttribute('src')).toBe('/one.wav');
    expect(el.querySelectorAll('[data-mk-wave-bar]')).toHaveLength(2);
    expect(audio.load).toHaveBeenCalledTimes(loaded);
  };
  el.setAttribute('label', 'New'); expectSource();
  expect(el.querySelector('input')!.getAttribute('aria-label')).toBe('Posición de New');
  expect(el.getAttribute('data-mk-direction')).toBe('outgoing');
  expect(el.querySelector('[data-mk-voice-message-status]')!.textContent).toBe('Leído');
  expect(el.querySelector('time')!.dateTime).toBe('2026-10-31T10:42:00');
  expect(el.querySelector<HTMLButtonElement>('[data-mk-wave-rate]')!.hidden).toBe(true);
  el.removeAttribute('label'); expect(el.querySelector('input')!.getAttribute('aria-label')).toContain('Ana');
  el.setAttribute('author', 'Luis'); expectSource(); expect(el.querySelector('time')!.textContent).toBe('10:42');
  el.removeAttribute('author'); expect(el.querySelector<HTMLElement>('[data-mk-voice-message-author]')!.hidden).toBe(true);
  expect(el.querySelector('input')!.getAttribute('aria-label')).toBe('Posición de mensaje de voz');
  el.setAttribute('status', 'sent'); el.removeAttribute('status');
  expect(el.querySelector<HTMLElement>('[data-mk-voice-message-status]')!.hidden).toBe(true);
  el.setAttribute('direction', 'outgoing'); el.removeAttribute('direction'); expect(el.getAttribute('data-mk-direction')).toBe('incoming');
  el.setAttribute('date-time', '2026-10-31T11:00:00'); expect(el.querySelector('time')!.dateTime).toBe('2026-10-31T11:00:00');
  el.removeAttribute('date-time'); expect(el.querySelector('time')!.hasAttribute('datetime')).toBe(false);
  expect(el.querySelector('time')!.textContent).toBe('10:42');
  el.setAttribute('timestamp', '10:44'); el.removeAttribute('timestamp'); expect(el.querySelector('time')!.hidden).toBe(true);
  expectSource(); el.remove();
});
