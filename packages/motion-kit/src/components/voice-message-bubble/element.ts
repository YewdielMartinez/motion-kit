import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createVoiceMessageBubble, type VoiceMessageBubbleInstance, type VoiceMessageBubbleOptions } from './engine';

export class MkVoiceMessageBubbleElement extends MkElement<VoiceMessageBubbleInstance> {
  static options: Record<string, OptionType> = { src: 'string', peaks: 'json', label: 'string', disabled: 'boolean', playbackRates: 'json', direction: 'string', author: 'string', timestamp: 'string', dateTime: 'string', status: 'string' };
  protected create(options: Record<string, unknown>) { return createVoiceMessageBubble(this, options as VoiceMessageBubbleOptions); }
  play() { return this.instance?.play() ?? Promise.resolve(false); }
  pause() { this.instance?.pause(); }
  seek(seconds: number) { this.instance?.seek(seconds); }
  update(options: Partial<VoiceMessageBubbleOptions>) { this.instance?.update(options); }
  get state() { return this.instance?.state; }
  get audio() { return this.instance?.audio ?? null; }
  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.instance.update({ src: undefined, peaks: undefined, label: undefined, disabled: undefined, playbackRates: undefined,
      direction: undefined, author: undefined, timestamp: undefined, dateTime: undefined, status: undefined, ...this.options });
  }
}
export const defineVoiceMessageBubble = () => defineElement('mk-voice-message-bubble', MkVoiceMessageBubbleElement);
