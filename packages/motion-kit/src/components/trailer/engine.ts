import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createDialog } from '../dialog/engine';

export interface TrailerOptions {
  triggers?: boolean | string;
  autoplay?: boolean;
  closeOnBackdrop?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}
export interface TrailerInstance extends Instance {
  open(origin?: HTMLElement | null): void;
  close(): void;
  toggle(origin?: HTMLElement | null): void;
  play(): Promise<boolean>;
  pause(): void;
  seek(seconds: number): void;
  setVolume(volume: number): void;
  readonly isOpen: boolean;
}
const time = (value: number) => {
  const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
};

/** Native modal + consumer-owned video, with optional accessible custom transport controls. */
export function createTrailer(root: HTMLElement | null, options: TrailerOptions = {}): TrailerInstance {
  const video = root?.querySelector<HTMLVideoElement>('video');
  if (!root || !video || root.tagName !== 'DIALOG') return inert({ open() {}, close() {}, toggle() {}, play: async () => false, pause() {}, seek() {}, setVolume() {}, isOpen: false });
  const scope = createScope();
  const get = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-mk-trailer-${name}]`);
  const playButton = get<HTMLButtonElement>('play');
  const muteButton = get<HTMLButtonElement>('mute');
  const fullButton = get<HTMLButtonElement>('fullscreen');
  // The Fullscreen API rejects HTMLDialogElement. A consumer can wrap media and
  // transport in a stage; otherwise fullscreen just the native video element.
  const fullTarget = get<HTMLElement>('stage') ?? video;
  const captionsButton = get<HTMLButtonElement>('captions');
  const seekInput = get<HTMLInputElement>('seek');
  const volumeInput = get<HTMLInputElement>('volume');
  const output = get<HTMLElement>('time');
  const status = get<HTMLElement>('status');
  const originalText = [output, status].filter((el): el is HTMLElement => !!el).map(el => [el, el.textContent] as const);
  scope.add(() => originalText.forEach(([el, text]) => { el.textContent = text; }));
  scope.attr(root, 'data-mk-trailer-ready', '');
  scope.attr(root, 'data-mk-trailer-state', 'paused');
  const controls = video.controls;
  // Keep the browser's controls unless the consumer supplied a complete transport.
  if (playButton && muteButton && seekInput && (!video.querySelector('track') || captionsButton)) video.controls = false;
  scope.add(() => { video.controls = controls; });
  for (const input of [seekInput, volumeInput]) {
    if (!input) continue;
    const initialValue = input.value;
    scope.add(() => { input.value = initialValue; });
    scope.attr(input, 'min', '0');
    scope.attr(input, 'max', '1');
    scope.attr(input, 'step', input === volumeInput ? '.01' : '.1');
    scope.attr(input, 'aria-label', input.getAttribute('aria-label') ?? (input === volumeInput ? 'Volumen' : 'Posición del video'));
  }
  if (status) scope.attr(status, 'role', 'status');
  const tell = (message: string) => { if (!scope.disposed && status) status.textContent = message; };
  const sync = () => {
    if (scope.disposed) return;
    const duration = Number.isFinite(video.duration) ? Math.max(0, video.duration) : 0;
    scope.attr(root, 'data-mk-trailer-state', video.ended ? 'ended' : video.paused ? 'paused' : 'playing');
    if (playButton) {
      scope.attr(playButton, 'aria-label', video.paused || video.ended ? 'Reproducir' : 'Pausar');
      scope.attr(playButton, 'aria-pressed', String(!video.paused && !video.ended));
    }
    if (muteButton) {
      scope.attr(muteButton, 'aria-label', video.muted ? 'Activar sonido' : 'Silenciar');
      scope.attr(muteButton, 'aria-pressed', String(video.muted));
    }
    if (seekInput) {
      scope.attr(seekInput, 'max', String(duration || 1));
      scope.attr(seekInput, 'disabled', duration ? null : '');
      scope.attr(seekInput, 'aria-valuetext', `${time(video.currentTime)} de ${time(duration)}`);
      seekInput.value = String(Number.isFinite(video.currentTime) ? video.currentTime : 0);
    }
    if (volumeInput) volumeInput.value = String(video.muted ? 0 : video.volume);
    if (captionsButton) {
      scope.attr(captionsButton, 'disabled', video.textTracks.length ? null : '');
      scope.attr(captionsButton, 'aria-pressed', String(video.textTracks[0]?.mode === 'showing'));
    }
    if (output) output.textContent = `${time(video.currentTime)} / ${time(duration)}`;
  };
  let playRequest = 0;
  let wantsPlayback = false;
  const pause = () => { if (!scope.disposed) { wantsPlayback = false; ++playRequest; video.pause(); sync(); } };
  const play = async () => {
    if (scope.disposed) return false;
    wantsPlayback = true;
    const request = ++playRequest;
    try {
      await video.play();
      if (scope.disposed || request !== playRequest) {
        // A stale request must not pause a newer play after a quick close/reopen.
        if (scope.disposed || !wantsPlayback) video.pause();
        return false;
      }
      tell('');
      sync();
      return true;
    } catch {
      if (scope.disposed || request !== playRequest) return false;
      wantsPlayback = false;
      tell('No se pudo reproducir el video. Revisa la fuente y vuelve a intentarlo.');
      sync();
      return false;
    }
  };
  const seek = (seconds: number) => {
    if (scope.disposed || !Number.isFinite(seconds) || !Number.isFinite(video.duration) || video.duration <= 0) return;
    video.currentTime = Math.max(0, Math.min(video.duration, seconds));
    sync();
  };
  const setVolume = (volume: number) => {
    if (scope.disposed || !Number.isFinite(volume)) return;
    video.volume = Math.max(0, Math.min(1, volume));
    video.muted = volume <= 0;
    sync();
  };
  const exitFullscreen = () => {
    if (document.fullscreenElement !== fullTarget) return;
    void document.exitFullscreen?.().catch(() => {});
  };
  const dialog = createDialog(root, {
    triggers: options.triggers,
    closeOnBackdrop: options.closeOnBackdrop ?? true,
    drag: false,
    autoResize: false,
    animateContent: false,
    onOpen: () => { sync(); if (options.autoplay) void play(); options.onOpen?.(); },
    onClose: () => { ++playRequest; pause(); exitFullscreen(); options.onClose?.(); },
  });
  if (playButton) scope.on(playButton, 'click', () => video.paused || video.ended ? void play() : pause());
  if (muteButton) scope.on(muteButton, 'click', () => { video.muted = !video.muted; sync(); });
  if (seekInput) scope.on(seekInput, 'input', () => seek(Number(seekInput.value)));
  if (volumeInput) scope.on(volumeInput, 'input', () => setVolume(Number(volumeInput.value)));
  if (captionsButton) scope.on(captionsButton, 'click', () => {
    const track = video.textTracks[0];
    if (track) track.mode = track.mode === 'showing' ? 'hidden' : 'showing';
    sync();
  });
  const fullscreen = async () => {
    if (scope.disposed) return;
    try {
      if (document.fullscreenElement === fullTarget) await document.exitFullscreen?.();
      else if (fullTarget.requestFullscreen) {
        await fullTarget.requestFullscreen();
        if (scope.disposed || !dialog.isOpen) exitFullscreen();
      }
      else tell('La pantalla completa no está disponible en este navegador.');
    } catch { tell('No se pudo abrir la pantalla completa.'); }
  };
  if (fullButton) {
    scope.attr(fullButton, 'aria-label', 'Pantalla completa');
    scope.on(fullButton, 'click', () => { void fullscreen(); });
    scope.on(document, 'fullscreenchange', () => {
      scope.attr(fullButton, 'aria-label', document.fullscreenElement === fullTarget ? 'Salir de pantalla completa' : 'Pantalla completa');
    });
  }
  for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'play', 'pause', 'ended', 'volumechange']) scope.on(video, event, sync);
  scope.on(video, 'error', () => { tell('El video no está disponible.'); scope.attr(root, 'data-mk-trailer-state', 'error'); });
  scope.on(root, 'keydown', (event) => {
    if (!dialog.isOpen || (event.target instanceof Element && event.target.closest('button, input, select, textarea, a, [contenteditable]'))) return;
    if (event.key === ' ' || event.key.toLowerCase() === 'k') { event.preventDefault(); video.paused ? void play() : pause(); }
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); seek(video.currentTime + (event.key === 'ArrowRight' ? 5 : -5)); }
    else if (event.key.toLowerCase() === 'm') { video.muted = !video.muted; sync(); }
  });
  sync();
  return {
    open: (origin) => { if (!scope.disposed) dialog.open(origin); },
    close: () => { if (!scope.disposed) dialog.close(); },
    toggle: (origin) => { if (!scope.disposed) dialog.toggle(origin); },
    play, pause, seek, setVolume,
    get isOpen() { return dialog.isOpen; },
    destroy() {
      if (scope.disposed) return;
      wantsPlayback = false;
      ++playRequest;
      video.pause();
      exitFullscreen();
      dialog.destroy();
      scope.dispose();
    },
  };
}
