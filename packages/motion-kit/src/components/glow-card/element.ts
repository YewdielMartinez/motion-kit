import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createGlowCard, type GlowCardInstance } from './engine';

/** <mk-glow-card></mk-glow-card> */
export class MkGlowCardElement extends MkElement<GlowCardInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createGlowCard(this, options);
  }
}

export const defineGlowCard = () => defineElement('mk-glow-card', MkGlowCardElement);
