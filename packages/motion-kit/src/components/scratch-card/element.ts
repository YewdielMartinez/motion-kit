import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createScratchCard, type ScratchCardInstance } from './engine';

/**
 * <mk-scratch-card class="mk-scratch-card" threshold="0.5">
 *   <div data-mk-scratch-content>…the coupon…</div>
 * </mk-scratch-card>
 * Emits mk:progress ({progress}) and mk:reveal.
 */
export class MkScratchCardElement extends MkElement<ScratchCardInstance> {
  static options: Record<string, OptionType> = { threshold: 'number', brush: 'number', coverLabel: 'string', revealLabel: 'string', revealedLabel: 'string', celebrate: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createScratchCard(this, options);
  }

  reveal() {
    this.instance?.reveal();
  }

  reset() {
    this.instance?.reset();
  }

  get revealed() {
    return this.instance?.revealed ?? false;
  }
}

export const defineScratchCard = () => defineElement('mk-scratch-card', MkScratchCardElement);
