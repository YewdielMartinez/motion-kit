import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createVoiceDots, type VoiceDotsInstance } from './engine';

/** <mk-voice-dots></mk-voice-dots> */
export class MkVoiceDotsElement extends MkElement<VoiceDotsInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createVoiceDots(this, options);
  }
}

export const defineVoiceDots = () => defineElement('mk-voice-dots', MkVoiceDotsElement);
