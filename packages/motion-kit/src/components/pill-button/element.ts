import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createPillButton, type PillButtonInstance } from './engine';

/**
 * <mk-pill-button><button type="button">Haz una pregunta</button></mk-pill-button>
 * The dark fill gathers into a circle around the arrow on hover. `expand` starts as the circle.
 */
export class MkPillButtonElement extends MkElement<PillButtonInstance> {
  static options: Record<string, OptionType> = { expand: 'boolean', icon: 'string' };

  protected create(options: Record<string, unknown>) {
    return createPillButton(this, options);
  }
}

export const definePillButton = () => defineElement('mk-pill-button', MkPillButtonElement);
