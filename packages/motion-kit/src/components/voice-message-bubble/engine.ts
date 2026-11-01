import { createScope } from '../../core/scope';
import type { WaveformPlayerInstance, WaveformPlayerOptions } from '../waveform-player/engine';
import { createWaveformPlayer } from '../waveform-player/engine';
import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';

export type VoiceMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
export interface VoiceMessageBubbleOptions extends WaveformPlayerOptions {
  direction?: 'incoming' | 'outgoing';
  author?: string;
  timestamp?: string;
  /** Optional machine-readable timestamp for the time element. */
  dateTime?: string;
  status?: VoiceMessageStatus;
}
export interface VoiceMessageBubbleInstance extends WaveformPlayerInstance {
  update(options: Partial<VoiceMessageBubbleOptions>): void;
}

const statusLabels: Record<VoiceMessageStatus, string> = { sending: 'Enviando', sent: 'Enviado', delivered: 'Entregado', read: 'Leído', failed: 'No enviado' };

/** A message presentation around the real waveform audio player. Never records audio. */
export function createVoiceMessageBubble(root: HTMLElement | null, options: VoiceMessageBubbleOptions = {}): VoiceMessageBubbleInstance {
  if (!root) return createWaveformPlayer(null, options);
  registerMotion();
  const scope = createScope();
  let opts = { ...options };
  const content = document.createElement('div');
  content.setAttribute('data-mk-voice-message-content', '');
  const header = document.createElement('div');
  header.setAttribute('data-mk-voice-message-header', '');
  const author = document.createElement('span');
  author.setAttribute('data-mk-voice-message-author', '');
  const caption = document.createElement('span');
  caption.setAttribute('data-mk-voice-message-caption', '');
  caption.textContent = 'Mensaje de voz';
  header.append(author, caption);
  const playerRoot = document.createElement('div');
  playerRoot.className = 'mk-waveform-player';
  const footer = document.createElement('div');
  footer.setAttribute('data-mk-voice-message-footer', '');
  const timestamp = document.createElement('time');
  const status = document.createElement('span');
  status.setAttribute('data-mk-voice-message-status', '');
  footer.append(timestamp, status);
  content.append(header, playerRoot, footer);
  root.append(content);
  scope.add(() => content.remove());
  scope.attr(root, 'data-mk-ready', '');
  scope.attr(root, 'data-mk-direction', 'incoming');
  const player = createWaveformPlayer(playerRoot);
  scope.add(() => player.destroy());
  const update = (next: Partial<VoiceMessageBubbleOptions>) => {
    if (scope.disposed) return;
    opts = { ...opts, ...next };
    author.textContent = opts.author ?? '';
    author.hidden = !opts.author;
    timestamp.textContent = opts.timestamp ?? '';
    timestamp.hidden = !opts.timestamp;
    if (opts.dateTime) timestamp.dateTime = opts.dateTime;
    else timestamp.removeAttribute('datetime');
    status.textContent = opts.status && statusLabels[opts.status] || '';
    status.hidden = !status.textContent;
    root.setAttribute('data-mk-direction', opts.direction === 'outgoing' ? 'outgoing' : 'incoming');
    const { direction: _direction, author: _author, timestamp: _timestamp, dateTime: _dateTime, status: _status, ...audio } = opts;
    player.update({ ...audio, label: opts.label ?? (opts.author ? `mensaje de voz de ${opts.author}` : 'mensaje de voz') });
  };
  update(options);
  // The message grows from its conversational edge, matching the shared chat
  // vocabulary. Its real controls remain available throughout the entrance.
  let entrance: gsap.core.Tween | null = null;
  if (!reduced()) {
    content.style.transformOrigin = opts.direction === 'outgoing' ? 'right bottom' : 'left bottom';
    entrance = gsap.fromTo(content, { scale: .88, opacity: 0, filter: 'blur(12px)', y: 10 }, { scale: 1, opacity: 1, filter: 'blur(0px)', y: 0, duration: .65, ease: EASE.signature, clearProps: 'transform,opacity,filter' });
  }
  scope.add(() => entrance?.kill());
  return { play: () => player.play(), pause: () => player.pause(), seek: n => player.seek(n), update,
    get state() { return player.state; }, get audio() { return player.audio; }, destroy: () => scope.dispose() };
}
