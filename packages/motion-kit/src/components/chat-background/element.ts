import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createChatBackground, type ChatBackgroundInstance } from './engine';

/** <mk-chat-background energy="0" scale="1"></mk-chat-background> inside any positioned container. */
export class MkChatBackgroundElement extends MkElement<ChatBackgroundInstance> {
  static options: Record<string, OptionType> = {};
  static get observedAttributes() {
    return ['energy', 'scale'];
  }

  protected create() {
    return createChatBackground(this, { energy: Number(this.getAttribute('energy')) || 0, scale: Number(this.getAttribute('scale')) || 1 });
  }

  // Energy changes every frame while recording: update the engine instead of rebuilding it.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'energy') this.instance.setEnergy(Number(next) || 0);
    if (name === 'scale') this.instance.setScale(Number(next) || 1);
  }

  setEnergy(energy: number) {
    this.instance?.setEnergy(energy);
  }

  busy(on: boolean) {
    this.instance?.busy(on);
  }
}

export const defineChatBackground = () => defineElement('mk-chat-background', MkChatBackgroundElement);
