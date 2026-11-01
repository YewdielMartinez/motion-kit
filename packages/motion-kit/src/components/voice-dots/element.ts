import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createVoiceDots, type VoiceDotsInstance, type VoiceState } from './engine';

/**
 * <mk-voice-dots class="mk-voice-dots" state="listening"></mk-voice-dots>
 * Dots that move with a voice. element.listen(stream) follows a microphone; emits mk:state ({state}).
 */
export class MkVoiceDotsElement extends MkElement<VoiceDotsInstance> {
  static options: Record<string, OptionType> = { state: 'string', count: 'number', colorful: 'boolean', size: 'number' };

  protected create(options: Record<string, unknown>) {
    return createVoiceDots(this, options);
  }

  /** A new state flows from where the dots are (the engine, and the audio it follows, stay). */
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (name === 'state' && this.instance) {
      this.instance.setState((next ?? 'idle') as VoiceState);
      return;
    }
    super.attributeChangedCallback(name, previous, next);
  }

  get state() {
    return this.instance?.state ?? 'idle';
  }

  set state(next: VoiceState) {
    this.setAttribute('state', next);
  }

  setLevel(level: number | number[]) {
    this.instance?.setLevel(level);
  }

  listen(source: MediaStream | HTMLMediaElement) {
    return this.instance?.listen(source) ?? Promise.resolve(() => {});
  }

  stop() {
    this.instance?.stop();
  }
}

export const defineVoiceDots = () => defineElement('mk-voice-dots', MkVoiceDotsElement);
