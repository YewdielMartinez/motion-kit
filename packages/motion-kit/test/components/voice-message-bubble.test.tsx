import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createRef } from 'react';
import { createVoiceMessageBubble, type VoiceMessageBubbleInstance } from '../../src/components/voice-message-bubble/engine';
import { VoiceMessageBubble } from '../../src/components/voice-message-bubble/react';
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
